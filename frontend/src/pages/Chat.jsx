import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MessageSquare,
  MessageSquarePlus,
  Send,
  ArrowLeft,
  ChevronDown,
  BadgeCheck,
  Smile,
} from "lucide-react";
import { Popover } from "@mui/material";
import { Avatar } from "../components/Identity";
import { api, ago, errorText } from "../services/api";
import { useSession } from "../context/Session";

const STARTER_MESSAGES = ["👋 Say hi", "Hey!", "What's up?"];
const CHAT_EMOJIS = ["😀", "😂", "🔥", "❤️", "👏", "🙌", "✨", "🚀", "👍", "🎉", "💯", "😊"];

export default function Chat() {
  const { notify } = useSession();
  const [conversations, setConversations] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [search, setSearch] = useState("");
  const [activePeer, setActivePeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [snoozed, setSnoozed] = useState(false);
  const [inboxFilter, setInboxFilter] = useState("all");
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const searchRef = useRef(null);
  const endRef = useRef(null);

  async function loadUsers() {
    setLoadingList(true);
    try {
      const res = await api.get("/chat/users");
      setConversations(res.data.data.conversations);
      setSuggested(res.data.data.suggested);
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openChat(peer) {
    setActivePeer(peer);
    setLoadingThread(true);
    setMessages([]);
    try {
      const res = await api.get(`/chat/${peer.username}`);
      setActivePeer(res.data.data.peer);
      setMessages(res.data.data.messages);
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setLoadingThread(false);
    }
  }

  async function sendText(rawText) {
    const clean = rawText.trim();
    if (!clean || !activePeer || sending) return;
    setSending(true);
    try {
      const res = await api.post(`/chat/${activePeer.username}`, { text: clean });
      setMessages((prev) => [...prev, res.data.data]);
      setText("");
      loadUsers();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSending(false);
    }
  }

  function handleSend(e) {
    e.preventDefault();
    sendText(text);
  }

  const q = search.trim().toLowerCase();
  const filteredConvos = conversations.filter((c) =>
    c.username.toLowerCase().includes(q),
  );
  const filteredSuggested = suggested.filter((u) =>
    u.username.toLowerCase().includes(q),
  );

  return (
    <div className="chat-shell">
      {/* Left pane: Inbox & Suggested */}
      <aside className={`chat-inbox-pane ${activePeer ? "hide-mobile" : ""}`}>
        <div className="chat-inbox-header chat-header-3col">
          <button
            type="button"
            className="chat-header-icon-btn"
            onClick={() => searchRef.current?.focus()}
            aria-label="New chat"
            title="New chat"
          >
            <MessageSquarePlus size={18} />
          </button>
          <h1>Chat</h1>
          <button
            type="button"
            className="chat-filter-btn"
            onClick={() => setInboxFilter((f) => (f === "all" ? "active" : "all"))}
          >
            <span>{inboxFilter === "all" ? "All" : "Active"}</span>
            <ChevronDown size={14} />
          </button>
        </div>

        <div className="chat-search-wrap">
          <div className="feed-search-wrap">
            <Search size={15} className="feed-search-icon" />
            <input
              ref={searchRef}
              type="text"
              className="feed-search-input tw-right-search"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search conversations"
            />
          </div>
        </div>

        <div className="chat-inbox-scroll">
          {loadingList ? (
            <p className="comments-muted" style={{ padding: 20, textAlign: "center" }}>
              Loading conversations…
            </p>
          ) : filteredConvos.length === 0 ? (
            <div className="chat-empty-inbox">
              <MessageSquare size={26} />
              <strong>Your inbox is empty</strong>
              <span>Conversations you have will show up here</span>
            </div>
          ) : (
            <div className="chat-convo-list">
              {filteredConvos.map((c) => (
                <button
                  key={c.username}
                  type="button"
                  className={`chat-convo-row ${activePeer?.username === c.username ? "active" : ""}`}
                  onClick={() => openChat(c)}
                >
                  <Avatar name={c.username} size={40} src={c.avatarUrl} />
                  <div className="chat-convo-meta">
                    <div className="chat-convo-top">
                      <strong>@{c.username}</strong>
                      <small>{ago(c.lastAt)}</small>
                    </div>
                    <span className="chat-convo-preview">
                      {c.fromSelf ? "You: " : ""}
                      {c.lastMessage}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {inboxFilter === "all" && filteredSuggested.length > 0 && (
            <div className="chat-suggested">
              <div className="chat-suggested-header">
                <h3>Suggested</h3>
                <button
                  type="button"
                  className="chat-snooze-btn"
                  onClick={() => setSnoozed((s) => !s)}
                >
                  {snoozed ? "Show" : "Snooze"}
                </button>
              </div>
              {!snoozed && (
                <div className="chat-suggested-list">
                  {filteredSuggested.slice(0, 6).map((u) => (
                    <div key={u.username} className="chat-suggested-row">
                      <div className="chat-suggested-user">
                        <Avatar name={u.username} size={38} src={u.avatarUrl} />
                        <div className="chat-suggested-meta">
                          <div className="chat-name-verified">
                            <strong>{u.username}</strong>
                            <BadgeCheck size={14} className="tw-verified-badge" />
                          </div>
                          <span>Huddle member</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="chat-pill-btn"
                        onClick={() => openChat(u)}
                      >
                        Chat
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Right pane: Active conversation or Empty State */}
      <section className={`chat-thread-pane ${!activePeer ? "hide-mobile" : ""}`}>
        {!activePeer ? (
          <div className="chat-start-empty">
            <div className="chat-start-icon">
              <MessageSquare size={30} />
            </div>
            <h2>Start Conversation</h2>
            <p>
              Choose from your existing conversations, or start a new one.
            </p>
            {filteredSuggested[0] && (
              <button
                type="button"
                className="chat-new-btn"
                onClick={() => openChat(filteredSuggested[0])}
              >
                New chat
              </button>
            )}
          </div>
        ) : (
          <div className="chat-thread-active">
            <div className="chat-thread-header">
              <button
                type="button"
                className="chat-back-btn"
                onClick={() => setActivePeer(null)}
                aria-label="Back to inbox"
              >
                <ArrowLeft size={18} />
              </button>
              <Link to={`/u/${activePeer.username}`} className="chat-peer-link">
                <Avatar name={activePeer.username} size={36} src={activePeer.avatarUrl} />
                <div className="chat-peer-meta">
                  <div className="chat-name-verified">
                    <strong>{activePeer.username}</strong>
                    <BadgeCheck size={14} className="tw-verified-badge" />
                  </div>
                  <small>Direct message</small>
                </div>
              </Link>
            </div>

            <div className="chat-messages-scroll">
              {loadingThread ? (
                <p className="comments-muted" style={{ textAlign: "center", padding: 24 }}>
                  Loading messages…
                </p>
              ) : messages.length === 0 ? (
                <div className="chat-peer-intro">
                  <Avatar name={activePeer.username} size={56} src={activePeer.avatarUrl} />
                  <strong>@{activePeer.username}</strong>
                  <span>Start a direct conversation on Huddle</span>
                  <Link to={`/u/${activePeer.username}`} className="chat-pill-btn">
                    View Profile
                  </Link>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m._id}
                    className={`chat-bubble-row ${m.fromSelf ? "mine" : "theirs"}`}
                  >
                    <div className="chat-bubble">
                      <p>{m.text}</p>
                      <small>{ago(m.createdAt)}</small>
                    </div>
                  </div>
                ))
              )}
              <div ref={endRef} />
            </div>

            {!loadingThread && messages.length === 0 && (
              <div className="chat-starters">
                {STARTER_MESSAGES.map((msg) => (
                  <button
                    key={msg}
                    type="button"
                    className="chat-starter-pill"
                    onClick={() => sendText(msg)}
                    disabled={sending}
                  >
                    {msg}
                  </button>
                ))}
              </div>
            )}

            <form className="chat-compose-bar" onSubmit={handleSend}>
              <button
                type="button"
                className="chat-emoji-trigger"
                onClick={(e) => setEmojiAnchor(e.currentTarget)}
                aria-label="Add emoji"
              >
                <Smile size={18} />
              </button>
              <Popover
                open={Boolean(emojiAnchor)}
                anchorEl={emojiAnchor}
                onClose={() => setEmojiAnchor(null)}
                anchorOrigin={{ vertical: "top", horizontal: "left" }}
                transformOrigin={{ vertical: "bottom", horizontal: "left" }}
                PaperProps={{ sx: { p: 1, borderRadius: "12px" } }}
              >
                <div className="emoji-grid">
                  {CHAT_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      className="emoji-btn"
                      onClick={() => {
                        setText((t) => (t + em).slice(0, 1000));
                        setEmojiAnchor(null);
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </Popover>
              <input
                type="text"
                className="comment-input"
                placeholder={`Message @${activePeer.username}…`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
              />
              <button
                type="submit"
                className="comment-submit"
                disabled={!text.trim() || sending}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
