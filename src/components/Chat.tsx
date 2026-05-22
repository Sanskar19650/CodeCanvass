import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  db,
  auth,
} from '../lib/firebase';

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
} from 'firebase/firestore';

import { Send } from 'lucide-react';

interface ChatProps {
  currentUser?: string;
  selectedUser?: string;
}

interface Message {
  id: string;
  sender: string;
  senderId: string;
  text: string;
  timestamp?: any;
}

// Permanent Room ID
const getRoomId = (
  user1: string,
  user2: string
) => {
  return [user1, user2]
    .sort()
    .join('_');
};

export default function Chat({
  currentUser,
  selectedUser,
}: ChatProps) {

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [input, setInput] =
    useState('');

  const messagesEndRef =
    useRef<HTMLDivElement>(null);

  // Safe fallback users
  const safeCurrentUser =
    currentUser || 'guest1';

  const safeSelectedUser =
    selectedUser || 'guest2';

  // Permanent shared room
  const roomId = getRoomId(
    safeCurrentUser,
    safeSelectedUser
  );

  // Auto scroll
  useEffect(() => {

    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });

  }, [messages]);

  // Ensure session exists
  const ensureSessionExists =
    async () => {

    const sessionRef = doc(
      db,
      'sessions',
      roomId
    );

    const sessionSnap =
      await getDoc(sessionRef);

    if (!sessionSnap.exists()) {

      await setDoc(sessionRef, {

        files: {},

        activeFile: 'chat',

        canvas: [],

        ownerId:
          auth.currentUser?.uid
          || safeCurrentUser,

        members: [
          auth.currentUser?.uid
          || safeCurrentUser,

          safeSelectedUser,
        ],

        updatedAt:
          serverTimestamp(),
      });
    }
  };

  // Listen messages
  useEffect(() => {

    if (!roomId) return;

    let unsubscribe:
      (() => void) | undefined;

    const setupListener =
      async () => {

      // Ensure room exists first
      await ensureSessionExists();

      const messagesRef =
        collection(
          db,
          'sessions',
          roomId,
          'messages'
        );

      const q = query(
        messagesRef,
        orderBy(
          'timestamp',
          'asc'
        )
      );

      unsubscribe = onSnapshot(

        q,

        (snapshot) => {

          const msgs: Message[] =

            snapshot.docs.map(
              (doc) => ({

                id: doc.id,

                ...(doc.data() as Omit<
                  Message,
                  'id'
                >),
              })
            );

          setMessages(msgs);
        },

        (error) => {

          console.error(
            'Firestore Error:',
            error
          );
        }
      );
    };

    setupListener();

    return () => {

      if (unsubscribe)
        unsubscribe();
    };

  }, [roomId]);

  // Send message
  const handleSend = async (
    e: React.FormEvent
  ) => {

    e.preventDefault();

    if (!input.trim()) return;

    // USER MUST BE LOGGED IN
    if (!auth.currentUser) {

      console.error(
        'User not authenticated'
      );

      return;
    }

    try {

      // Ensure room exists
      await ensureSessionExists();

      console.log(
        auth.currentUser
      );

      await addDoc(

        collection(
          db,
          'sessions',
          roomId,
          'messages'
        ),

        {
          // Sender name
          sender:
            auth.currentUser
              .displayName

            ||

            auth.currentUser
              .email

            ||

            'Anonymous',

          // Firebase UID
          senderId:
            auth.currentUser.uid,

          text:
            input.trim(),

          timestamp:
            serverTimestamp(),
        }
      );

      setInput('');

    } catch (error) {

      console.error(
        'Send Message Error:',
        error
      );
    }
  };

  return (

    <div className="flex flex-col h-full bg-slate-900">

      {/* Header */}
      <div className="p-4 border-b border-slate-700 bg-slate-800">

        <h2 className="text-white font-semibold text-lg">
          {safeSelectedUser}
        </h2>

      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">

        {messages.length === 0 && (

          <div className="text-center text-slate-500 text-sm mt-10">
            No messages yet
          </div>
        )}

        {messages.map((msg) => (

          <div
            key={msg.id}

            className={`flex ${
              msg.senderId ===
              auth.currentUser?.uid

                ? 'justify-end'

                : 'justify-start'
            }`}
          >

            <div
              className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm break-words ${
                msg.senderId ===
                auth.currentUser?.uid

                  ? 'bg-blue-600 text-white rounded-br-sm'

                  : 'bg-slate-700 text-white rounded-bl-sm'
              }`}
            >

              {/* Sender */}
              <div className="text-[10px] opacity-70 mb-1 font-semibold">

                {msg.sender}

              </div>

              {/* Message */}
              <div>
                {msg.text}
              </div>

              {/* Time */}
              <div className="text-[10px] opacity-60 mt-1 text-right">

                {msg.timestamp?.toDate

                  ? new Date(
                      msg.timestamp.toDate()
                    ).toLocaleTimeString(
                      [],
                      {
                        hour: '2-digit',
                        minute: '2-digit',
                      }
                    )

                  : ''}

              </div>

            </div>

          </div>
        ))}

        <div ref={messagesEndRef} />

      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}

        className="p-4 border-t border-slate-700 bg-slate-800"
      >

        <div className="flex items-center gap-2">

          <input
            type="text"

            value={input}

            onChange={(e) =>
              setInput(
                e.target.value
              )
            }

            placeholder="Type a message..."

            className="flex-1 bg-slate-700 text-white px-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"

            className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-xl transition-colors"
          >

            <Send size={18} />

          </button>

        </div>

      </form>

    </div>
  );
}