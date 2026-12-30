"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FFFFFF] p-6 text-[#000000]">
        <div className="max-w-md rounded-3xl border border-[#000000] bg-[#FFFFFF] p-8 text-center shadow-none">
          <h1 className="text-xl font-semibold">FitOS encountered an error</h1>
          <p className="mt-2 text-sm text-[#000000]">
            Please try reloading the application. No health records were modified.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-5 rounded-full bg-[#000000] px-5 py-2 text-xs font-medium text-[#FFFFFF]"
          >
            Reload FitOS
          </button>
        </div>
      </body>
    </html>
  );
}
