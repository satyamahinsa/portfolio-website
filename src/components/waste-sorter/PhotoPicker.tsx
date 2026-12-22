"use client";

import { useRef, useState } from "react";
import { ImageUp, LockKeyhole } from "lucide-react";
import { CameraButton } from "./Camera";
import { ACCEPT } from "./classifier/files";

export const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-3.5 py-2.5 text-sm font-medium text-accent-fg transition-transform hover:scale-[1.03] sm:px-5";
export const quietButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-surface-2 sm:px-5";

/** A button that opens the file dialog. */
export function PhotoButton({
  multiple = false,
  quiet = false,
  className = "",
  onFiles,
  children,
}: {
  multiple?: boolean;
  quiet?: boolean;
  className?: string;
  onFiles: (files: File[]) => void;
  children: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        hidden
        aria-label={multiple ? "Photo files" : "Photo file"}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = ""; // lets the same photo be chosen again
        }}
      />
      <button type="button" onClick={() => input.current?.click()} className={`${quiet ? quietButton : primaryButton} ${className}`}>
        {children}
      </button>
    </>
  );
}

/** The empty state of both modes: a drop area with buttons, then what comes next. `room` is how many photos fit. */
export function PhotoPicker({
  room = 1,
  hint,
  onFiles,
  children,
}: {
  room?: number;
  hint: string;
  onFiles: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const multiple = room > 1;
  const [dragging, setDragging] = useState(false);
  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles([...e.dataTransfer.files]);
        }}
        className={`rounded-[1.25rem] border border-dashed px-6 py-8 text-center transition-colors sm:py-10 ${
          dragging ? "border-accent bg-accent-soft" : "border-accent/50"
        }`}
      >
        <ImageUp className="mx-auto size-8 text-accent" aria-hidden />
        <p className="mt-4 hidden text-lg font-medium sm:block">{multiple ? "Drop your photos here" : "Drop a photo here"}</p>
        <p className="mt-4 text-sm text-muted sm:mt-1">{hint}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <CameraButton room={room} onFiles={onFiles}>
            {multiple ? "Take photos" : "Take a photo"}
          </CameraButton>
          <PhotoButton multiple={multiple} onFiles={onFiles}>
            <ImageUp className="size-4" aria-hidden /> {multiple ? "Choose photos" : "Choose a photo"}
          </PhotoButton>
        </div>
      </div>
      {children}
      <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-muted">
        <LockKeyhole className="size-4 shrink-0" aria-hidden /> Your photos never leave this device.
      </p>
    </div>
  );
}
