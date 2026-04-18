"use client";

import React from "react";
import { CheckCircle2, Loader2, SendHorizonal } from "lucide-react";
import styles from "./ScanCompletionPanel.module.css";

type Message = {
  id: string;
  content: string;
  sender: string;
  createdAt: string;
};

type ScanCompletionPanelProps = {
  capturedImages: (string | null)[];
  viewLabels: string[];
  messages: Message[];
  messagesLoading: boolean;
  messageInput: string;
  messageSending: boolean;
  onMessageInputChange: (value: string) => void;
  onSendMessage: () => void | Promise<void>;
};

export default function ScanCompletionPanel({
  capturedImages,
  viewLabels,
  messages,
  messagesLoading,
  messageInput,
  messageSending,
  onMessageInputChange,
  onSendMessage,
}: ScanCompletionPanelProps) {
  const handleSend = () => void onSendMessage();
  return (
    <section className={styles.panel}>
      <div className={styles.hero}>
        <div className="min-w-0">
          <p className={styles.eyebrow}>Results</p>
          <h2 className={styles.title}>Scan Complete</h2>
          <p className={styles.subtitle}>
            Your 5-angle scan is ready. You can now send a message to the clinic.
          </p>
        </div>
        <CheckCircle2 size={42} className="shrink-0 text-green-500" />
      </div>

      <div className={styles.grid}>
        <div className={styles.viewsCard}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionTitle}>Captured views</p>
          </div>
          <div className={styles.viewsGrid}>
            {viewLabels.map((label, index) => (
              <div key={label} className={styles.thumb}>
                {capturedImages[index] ? (
                  <img
                    src={capturedImages[index] as string}
                    alt={label}
                    className={styles.thumbImage}
                  />
                ) : (
                  <div className={styles.thumbPlaceholder}>Missing</div>
                )}
                <div className={styles.thumbLabel}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.messageCard}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionTitle}>Quick message</p>
            <p className={styles.sectionCopy}>Ask a question or share symptoms with the clinic.</p>
          </div>

          <div className={styles.messageBody}>
            {messagesLoading ? (
              <div className={styles.messageLoading}>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading conversation
              </div>
            ) : messages.length === 0 ? (
              <div className={styles.messageEmpty}>
                No messages yet. Tell the clinic about pain, sensitivity, or any concerns before the consult.
              </div>
            ) : (
              <div className={styles.messageList}>
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`${styles.bubble} ${
                      message.sender === "patient"
                        ? styles.patientBubble
                        : styles.dentistBubble
                    }`}
                  >
                    {message.content}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.composer}>
            <input
              value={messageInput}
              onChange={(event) => onMessageInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type your message"
              className={styles.input}
            />
            <button
              onClick={handleSend}
              disabled={messageSending || !messageInput.trim()}
              className={styles.sendButton}
            >
              {messageSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SendHorizonal className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
