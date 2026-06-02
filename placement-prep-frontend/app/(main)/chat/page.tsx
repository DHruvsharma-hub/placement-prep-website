"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { api } from "@/lib/api";
import { getSocket, connectSocket, disconnectSocket } from "@/lib/socket";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Send, MessageSquare, Briefcase, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface Conversation {
  _id: string;
  participants: any[];
  lastMessage?: {
    _id: string;
    text: string;
    sender: string;
    recipient: string;
    isRead: boolean;
    createdAt: string;
  };
  updatedAt: string;
}

interface Message {
  _id: string;
  conversation: string;
  sender: string;
  recipient: string;
  text: string;
  isRead: boolean;
  createdAt: string;
}

function ChatContent() {
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  // Initialize WebSockets
  useEffect(() => {
    if (!user) return;
    connectSocket();
    const socket = getSocket();

    const handleReceiveMessage = (msg: Message) => {
      if (activeConv && msg.conversation === activeConv._id) {
        setMessages((prev) => [...prev, msg]);
        api.get(`/chats/messages/${activeConv._id}`);
      }
      fetchConversations();
    };

    const handleMessageSent = (msg: Message) => {
      if (activeConv && msg.conversation === activeConv._id) {
        setMessages((prev) => [...prev, msg]);
      }
      fetchConversations();
    };

    socket.on("receive_message", handleReceiveMessage);
    socket.on("message_sent", handleMessageSent);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
      socket.off("message_sent", handleMessageSent);
      disconnectSocket();
    };
  }, [user, activeConv]);

  // Fetch all conversations
  const fetchConversations = async (selectIdAfterFetch?: string) => {
    try {
      const res = await api.get("/chats/conversations");
      const list = res.data?.data?.conversations || [];
      setConversations(list);
      
      if (selectIdAfterFetch) {
        const found = list.find((c: Conversation) => c._id === selectIdAfterFetch);
        if (found) setActiveConv(found);
      }
    } catch (err) {
      console.error("Failed to fetch conversations", err);
    } finally {
      setLoadingConvs(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  // Handle URL query params
  useEffect(() => {
    const convId = searchParams.get("conversationId");
    const userId = searchParams.get("userId");

    const initFromParams = async () => {
      if (convId) {
        fetchConversations(convId);
      } else if (userId) {
        try {
          setLoadingMsgs(true);
          const res = await api.post("/chats/conversations", { recipientId: userId });
          const newConv = res.data?.data?.conversation;
          if (newConv) {
            await fetchConversations(newConv._id);
            setActiveConv(newConv);
          }
        } catch (err) {
          console.error("Failed to initialize conversation", err);
        } finally {
          setLoadingMsgs(false);
        }
      }
    };

    if (user && (convId || userId)) {
      initFromParams();
    }
  }, [searchParams, user]);

  // Fetch messages for active conversation
  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        setLoadingMsgs(true);
        const res = await api.get(`/chats/messages/${activeConv._id}`);
        setMessages(res.data?.data?.messages || []);
      } catch (err) {
        console.error("Failed to fetch messages", err);
      } finally {
        setLoadingMsgs(false);
      }
    };

    fetchMessages();
  }, [activeConv]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv || !user) return;

    const recipient = activeConv.participants.find((p) => p._id !== user._id);
    if (!recipient) return;

    const socket = getSocket();
    socket.emit("send_message", {
      recipientId: recipient._id,
      text: inputText.trim(),
    });

    setInputText("");
  };

  // Helper to get recipient details
  const getRecipient = (conv: Conversation) => {
    return conv.participants.find((p) => p._id !== user?._id) || { name: "User", role: "student" };
  };

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-800">Please Login</h2>
          <p className="text-slate-500 mt-2">You need to be logged in to view messages.</p>
          <Link href="/login" className="mt-4 inline-block">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-6xl">
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden flex h-[calc(100vh-10rem)] min-h-[500px]">
        {/* Sidebar */}
        <div className={`w-full md:w-80 border-r flex flex-col bg-slate-50/50 ${activeConv ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b bg-white flex justify-between items-center">
            <h1 className="text-xl font-bold text-slate-900">Conversations</h1>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConvs ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#C05800]" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <MessageSquare className="h-10 w-10 mx-auto text-slate-300 mb-3" />
                <p className="text-sm">No conversations yet.</p>
                <p className="text-xs mt-1 text-slate-400">Message a senior from their interview experience details page.</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const recipient = getRecipient(conv);
                const isSelected = activeConv?._id === conv._id;
                const hasUnread = conv.lastMessage && 
                                  conv.lastMessage.sender !== user._id && 
                                  !conv.lastMessage.isRead;

                return (
                  <button
                    key={conv._id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full text-left p-4 flex gap-3 hover:bg-slate-50 transition-colors ${isSelected ? 'bg-orange-50/50 border-r-2 border-[#C05800]' : ''}`}
                  >
                    <Avatar name={recipient.name} url={recipient.profilePhoto} className="flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <h3 className={`text-sm font-semibold truncate ${hasUnread ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                          {recipient.name}
                        </h3>
                        {conv.lastMessage && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(conv.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate capitalize mt-0.5">{recipient.role}</p>
                      {conv.lastMessage && (
                        <p className={`text-xs truncate mt-1 ${hasUnread ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          {conv.lastMessage.text}
                        </p>
                      )}
                    </div>
                    {hasUnread && (
                      <div className="h-2 w-2 rounded-full bg-[#C05800] self-center"></div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Pane */}
        <div className={`flex-1 flex flex-col bg-white ${!activeConv ? 'hidden md:flex justify-center items-center text-slate-500 bg-slate-50/30' : 'flex'}`}>
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b flex items-center gap-3">
                <button
                  onClick={() => setActiveConv(null)}
                  className="md:hidden p-1 hover:bg-slate-100 rounded-md"
                >
                  <ArrowLeft className="h-5 w-5 text-slate-600" />
                </button>
                {(() => {
                  const recipient = getRecipient(activeConv);
                  return (
                    <>
                      <Avatar name={recipient.name} url={recipient.profilePhoto} />
                      <div>
                        <h2 className="font-semibold text-slate-900 text-sm">{recipient.name}</h2>
                        {recipient.placedAt ? (
                          <p className="text-[10px] text-[#C05800] flex items-center gap-1 font-medium mt-0.5">
                            <Briefcase className="h-3 w-3" /> Placed at {recipient.placedAt}
                          </p>
                        ) : (
                          <p className="text-[10px] text-slate-500 truncate capitalize mt-0.5">{recipient.role}</p>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Message log */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {loadingMsgs && messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-[#C05800]" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isOwn = msg.sender === user._id;
                    return (
                      <div
                        key={msg._id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm ${
                            isOwn
                              ? 'bg-[#C05800] text-white rounded-tr-none'
                              : 'bg-white border text-slate-800 rounded-tl-none shadow-sm'
                          }`}
                        >
                          <p className="leading-relaxed break-words">{msg.text}</p>
                          <span
                            className={`text-[9px] block text-right mt-1 ${
                              isOwn ? 'text-orange-200' : 'text-slate-400'
                            }`}
                          >
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Send Box */}
              <form onSubmit={handleSendMessage} className="p-4 border-t bg-white flex gap-3">
                <Input
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-xl h-11 bg-slate-50 border-slate-200 text-slate-800 text-sm focus:bg-white animate-none"
                />
                <Button type="submit" disabled={!inputText.trim()} className="h-11 px-4 rounded-xl gap-1 bg-[#C05800] hover:bg-[#713600]">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center p-8">
              <MessageSquare className="h-16 w-16 mx-auto text-slate-300 mb-4 animate-bounce" />
              <h2 className="text-lg font-semibold text-slate-700">Your Messages</h2>
              <p className="text-slate-500 text-sm mt-1 max-w-sm">
                Select a conversation from the sidebar or navigate to a senior's interview experience details to message them.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ChatPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-8 max-w-6xl flex h-[600px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#C05800]" />
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}

export default ChatPage;
