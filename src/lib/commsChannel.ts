"use client";

import { getSupabaseClient } from "@/lib/supabase";

export type CommsSignal =
  | {
      kind: "chat_message";
      conversationId: string;
      senderId: string;
      senderName: string;
      recipientName: string;
      text: string;
      imageUrl?: string;
      listingId?: string;
      cropName?: string;
      timestamp: string;
    }
  | {
      kind: "typing";
      conversationId: string;
      senderId: string;
      senderName: string;
      isTyping: boolean;
    }
  | {
      kind: "rtc_offer";
      callId: string;
      fromId: string;
      fromName: string;
      toName: string;
      mode: "voice" | "video";
      cropName?: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      kind: "rtc_answer";
      callId: string;
      fromId: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      kind: "rtc_ice";
      callId: string;
      fromId: string;
      candidate: RTCIceCandidateInit;
    }
  | {
      kind: "rtc_decline" | "rtc_end";
      callId: string;
      fromId: string;
    };

const CHANNEL_NAME = "agridev-marketplace-comms-v1";

export function subscribeCommsSignals(
  onSignal: (signal: CommsSignal) => void
): () => void {
  const cleanups: (() => void)[] = [];

  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (ev: MessageEvent<CommsSignal>) => {
      if (ev.data && typeof ev.data === "object" && "kind" in ev.data) {
        onSignal(ev.data);
      }
    };
    cleanups.push(() => bc.close());
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const ch = supabase.channel(CHANNEL_NAME);
    ch.on("broadcast", { event: "signal" }, ({ payload }) => {
      if (payload && typeof payload === "object" && "kind" in payload) {
        onSignal(payload as CommsSignal);
      }
    }).subscribe();
    cleanups.push(() => {
      void supabase.removeChannel(ch);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

export function publishCommsSignal(signal: CommsSignal): void {
  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage(signal);
    bc.close();
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const ch = supabase.channel(CHANNEL_NAME);
    void ch.send({
      type: "broadcast",
      event: "signal",
      payload: signal,
    });
  }
}

export const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};
