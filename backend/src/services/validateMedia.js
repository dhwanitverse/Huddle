import { PDFDocument, PDFDict, PDFName, PDFArray } from "pdf-lib";
import yauzl from "yauzl";
import { SaxesParser } from "saxes";
import mediaInfoFactory from "mediainfo.js";

function requireValid(condition) {
  if (!condition) throw Error("Unsupported content");
}

const blockedPdfNames = new Set(["JavaScript","JS","Launch","EmbeddedFile","EmbeddedFiles","Filespec","RichMedia","XFA","OpenAction","AA","SubmitForm","ImportData","GoToR","GoToE","Rendition","Movie","Sound","3D"]);
async function checkPdf(bytes) {
  requireValid(bytes.subarray(0,5).toString() === "%PDF-" && bytes.subarray(-1024).toString("latin1").trimEnd().endsWith("%%EOF"));
  const doc = await PDFDocument.load(bytes, {throwOnInvalidObject:true});
  requireValid(doc.getPageCount() > 0);
  function inspect(object) {
    if (object instanceof PDFName) requireValid(!blockedPdfNames.has(object.decodeText()));
    else if (object instanceof PDFDict) {
      for (const [key,value] of object.entries()) {inspect(key); inspect(value);}
    } else if (object instanceof PDFArray) object.asArray().forEach(inspect);
    else if (object?.dict) inspect(object.dict);
  }
  for (const [,object] of doc.context.enumerateIndirectObjects()) inspect(object);
}

const officeTypes = {
  docx: ["word/document.xml","document","wordprocessingml.document"],
  pptx: ["ppt/presentation.xml","presentation","presentationml.presentation"],
};
async function checkOffice(bytes,ext) {
  requireValid(bytes.readUInt32LE(0) === 0x04034b50);
  const zip = await yauzl.fromBufferPromise(bytes);
  const [main,root,type] = officeTypes[ext];
  const seen = new Set();
  let expanded = 0, declared = false, linked = false, mainRoot = false;
  try {
    requireValid(zip.entryCount <= 1600);
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName;
      expanded += entry.uncompressedSize;
      requireValid(!seen.has(name) && expanded <= 48*1024*1024 && !(entry.generalPurposeBitFlag & 1));
      seen.add(name);
      if (name.endsWith("/")) continue;
      const printerSettings=/^(ppt|word)\/printerSettings\/printerSettings\d+\.bin$/.test(name);
      requireValid(printerSettings || /\.(xml|rels|jpeg|jpg|png|gif|webp)$/i.test(name) && !/(activeX|embeddings|vbaProject|externalLinks|customUI)/i.test(name));
      const stream = await zip.openReadStreamPromise(entry);
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      if (printerSettings) {
        const macTicket=body.length>12 && body.readUInt32LE(0)===2 && body.readUInt32LE(8)<=body.length-12 && body.toString("ascii",12,17)==="<?xml";
        const windowsTicket=body.length>=76 && body.readUInt16LE(68)>=76 && body.readUInt16LE(68)+body.readUInt16LE(70)<=body.length && body.readUInt16LE(64)===0x0401;
        requireValid(body.length<=262144 && (macTicket || windowsTicket));
        continue;
      }
      if (!/\.(xml|rels)$/i.test(name)) {
        const prefix=body.subarray(0,12);
        const ext=name.split(".").at(-1).toLowerCase();
        requireValid(ext==="png"?prefix.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex")):
          ext==="gif"?/^GIF8[79]a/.test(prefix.toString()):ext==="webp"?prefix.toString("ascii",0,4)==="RIFF"&&prefix.toString("ascii",8)==="WEBP":prefix.readUInt16BE(0)===0xffd8);
        continue;
      }
      const xml = new SaxesParser({xmlns:true});
      let first=true;
      xml.on("doctype",()=>requireValid(false));
      xml.on("opentag",node=>{
        const attr=k=>node.attributes[k]?.value;
        if (first && name===main) mainRoot=node.local===root;
        first=false;
        if(name==="[Content_Types].xml" && node.local==="Override" && attr("PartName")==="/"+main)
          declared=attr("ContentType")==="application/vnd.openxmlformats-officedocument."+type+".main+xml";
        if(node.local==="Relationship") {
          if(attr("TargetMode")==="External") requireValid(attr("Type")?.endsWith("/hyperlink") && /^(https?:|mailto:)/i.test(attr("Target")));
          if(name==="_rels/.rels" && attr("Type")?.endsWith("/officeDocument") && attr("Target")?.replace(/^\//,"")===main) linked=true;
        }
        requireValid(!["object","oleObject","altChunk","fldSimple","instrText"].includes(node.local));
      });
      xml.write(body.toString("utf8")).close();
    }
    requireValid(declared && linked && mainRoot);
  } finally {zip.close();}
}

export async function validateMedia(bytes,ext) {
  if(ext==="pdf") return checkPdf(bytes);
  if(ext in officeTypes) return checkOffice(bytes,ext);
  requireValid(ext==="mp4"?bytes.toString("ascii",4,8)==="ftyp":bytes.readUInt32BE(0)===0x1a45dfa3);
  const info=await mediaInfoFactory({format:"object"});
  try {
    const result=await info.analyzeData(bytes.length,(size,offset)=>bytes.subarray(offset,offset+size));
    const tracks=result.media?.track||[];
    requireValid(tracks.some(t=>t["@type"]==="General" && t.Format===(ext==="mp4"?"MPEG-4":"WebM")));
    requireValid(tracks.some(t=>t["@type"]==="Video" && Number(t.Width)>0 && Number(t.Height)>0 && ["AVC","VP8","VP9","AV1"].includes(t.Format)));
  } finally {info.close();}
}

