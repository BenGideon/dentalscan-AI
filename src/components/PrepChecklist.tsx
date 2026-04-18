"use client";

import React from "react";

type PrepChecklistProps = {
  tips: string[];
};

export default function PrepChecklist({ tips }: PrepChecklistProps) {
  return (
    <div className="mt-5 w-full max-w-[28rem] rounded-3xl border border-zinc-200 bg-white px-4 py-3 shadow-[0_12px_34px_rgba(15,23,42,0.08)] sm:max-w-[34rem]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-zinc-500">
        Prep checklist
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-700">
        {tips.map((tip) => (
          <span key={tip} className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            {tip}
          </span>
        ))}
      </div>
    </div>
  );
}
