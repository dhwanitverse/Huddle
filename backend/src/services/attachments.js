import path from "node:path";
import {randomUUID} from "node:crypto";
import {mkdir,writeFile,unlink} from "node:fs/promises";
import {v2 as cloud} from "cloudinary";
import {fail} from "../middleware/session.js";
import {uploads,saveImage,discardImage} from "./images.js";
import {validateMedia} from "./validateMedia.js";

const types={
  jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",
  mp4:"video/mp4",webm:"video/webm",pdf:"application/pdf",
  docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export async function saveAttachment(file) {
  const name=path.win32.basename(file.originalname).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,"").slice(-180);
  const ext=path.extname(name).slice(1).toLowerCase();
  const mime=Object.hasOwn(types,ext)?types[ext]:null;
  if(!mime) throw fail(422,"Choose a supported photo, video or document.");
  const kind=mime.startsWith("image/")?"image":mime.startsWith("video/")?"video":"document";
  if(["image","avatar","banner"].includes(file.fieldname)&&kind!=="image") throw fail(422,"Choose an image for the photo field.");
  const limit={image:5,video:25,document:10}[kind];
  if(file.size>limit*1024*1024) throw fail(413,"The "+kind+" limit is "+limit+" MB.");
  if(kind==="image") {
    const image=await saveImage(file.buffer);
    return {...image,attachment:{kind,name,url:image.imageUrl,publicId:image.imagePublicId,mime:"image/webp",size:file.size}};
  }
  try {await validateMedia(file.buffer,ext);}
  catch {throw fail(422,"Invalid or unsupported "+ext.toUpperCase()+" content. Use a standard video or a document without active or embedded content.");}
  const filename=randomUUID()+"."+ext;
  let url,publicId;
  if(process.env.CLOUDINARY_CLOUD_NAME) {
    const resource_type=kind==="video"?"video":"raw";
    const result=await new Promise((resolve,reject)=>cloud.uploader.upload_stream({
      resource_type,folder:process.env.CLOUDINARY_MEDIA_FOLDER||"huddle",public_id:resource_type==="raw"?filename:path.parse(filename).name,overwrite:false
    },(err,value)=>err?reject(err):resolve(value)).end(file.buffer));
    url=result.secure_url;publicId=result.public_id;
  } else {
    await mkdir(uploads,{recursive:true});
    await writeFile(path.join(uploads,filename),file.buffer,{flag:"wx"});
    url="/uploads/"+filename;publicId=filename;
  }
  return {attachment:{kind,name,mime,size:file.size,url,publicId}};
}
export function discardAttachment(fields) {
  const a=fields.attachment;
  if(a.kind==="image") return discardImage(fields);
  return process.env.CLOUDINARY_CLOUD_NAME?cloud.uploader.destroy(a.publicId,{resource_type:a.kind==="video"?"video":"raw"}):unlink(path.join(uploads,a.publicId));
}
