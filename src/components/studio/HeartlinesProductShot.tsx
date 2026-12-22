import { forwardRef, useLayoutEffect, useRef, useState } from "react";
import { ChatHeader } from "@/components/chat/ChatHeader";
import AIChatMessage from "@/components/chat/AIChatMessage";
import AIChatInput from "@/components/chat/AIChatInput";
import { productInitial, productScale, productTimestamp, type ThreadMessage } from "@/lib/socialPosts";
import "./product-shot.css";

const noop = () => {};

/** No member data, chat coordinator, provider calls or live chat side effects. */
export const HeartlinesProductShot = forwardRef<HTMLDivElement, { messages: ThreadMessage[] }>(
  ({ messages }, ref) => {
    const stream = useRef<HTMLDivElement>(null);
    const [fontSize, setFontSize] = useState(16);
    const [fits, setFits] = useState(true);
    const signature = JSON.stringify(messages);
    useLayoutEffect(() => { setFontSize(16); }, [signature]);
    useLayoutEffect(() => {
      const element = stream.current;
      if (!element) return;
      const check = () => {
        const children = Array.from(element.children);
        const required = children.reduce((height, child) => height + (child as HTMLElement).offsetHeight, 0) + Math.max(0, children.length - 1) * 12 + 40;
        const overflow = required > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1;
        // Whole sizes only: the image exporter rounds fractional sizes down, which re-wraps the downloaded text.
        if (overflow && fontSize > 15) setFontSize(fontSize - 1);
        else setFits(!overflow);
      };
      const observer = new ResizeObserver(check);
      observer.observe(element);
      for (const child of element.children) observer.observe(child);
      void document.fonts.ready.then(check);
      check();
      return () => observer.disconnect();
    }, [signature, fontSize]);

    return (
      <div ref={ref} className="heartlines-product-shot" data-testid="product-shot" data-product-fits={fits} data-product-size={fontSize}>
        <div className="product-shot-interface" style={{ "--product-message-size": `${fontSize}px`, "--product-scale": productScale(messages) } as React.CSSProperties}>
          <div className="product-shot-header">
            <ChatHeader onNewConversation={noop} onOpenSidebar={noop} />
          </div>
          <div ref={stream} className="product-shot-messages" role="list" aria-label="Fictional demonstration conversation">
            {messages.map((m, i) => (
              <AIChatMessage key={i} userName={productInitial(messages)}
                message={{ id: i + 1, type: m.side === "right" ? "user" : "ai", content: m.text, timestamp: productTimestamp(m) }} />
            ))}
          </div>
          <div className="product-shot-composer">
            <AIChatInput onSendMessage={noop} loading={false} readOnly placeholder="" />
          </div>
        </div>
      </div>
    );
  },
);
HeartlinesProductShot.displayName = "HeartlinesProductShot";