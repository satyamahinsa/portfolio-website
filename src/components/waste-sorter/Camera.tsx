"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Camera, SwitchCamera, X } from "lucide-react";
import { PhotoButton, primaryButton, quietButton } from "./PhotoPicker";

const PROBLEMS: Record<string, string> = {
  NotAllowedError: "The camera is blocked. Allow it in your browser's settings for this page, or choose a photo instead.",
  NotFoundError: "No camera found on this device. Choose a photo instead.",
  NotReadableError: "Another app is using the camera. Close it and try again, or choose a photo instead.",
};
const OTHER = "The camera couldn't be started. Choose a photo instead.";

type Shot = { file: File; url: string };
type Props = { room: number; onFiles: (files: File[]) => void; onClose: () => void };

/** The middle square of the current frame, which is also the part the model looks at. */
async function capture(video: HTMLVideoElement): Promise<File> {
  const size = Math.min(video.videoWidth, video.videoHeight);
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  canvas.getContext("2d")!.drawImage(video, (size - video.videoWidth) / 2, (size - video.videoHeight) / 2);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  return new File([blob!], `camera-${Date.now()}.jpg`, { type: "image/jpeg" });
}

/** A live camera. With room for one photo it closes after the first shot; otherwise shots are collected. */
function CameraDialog({ room, onFiles, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const shutter = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const [device, setDevice] = useState<string | null>(null); // null lets the browser choose, the back camera if there is one
  const [devices, setDevices] = useState<string[]>([]);
  const [live, setLive] = useState<{ id: string; mirrored: boolean } | null>(null);
  const [problem, setProblem] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const taken = useRef<string[]>([]);
  const several = room > 1;

  // Closing while the dialog is still on the page gives the focus back to the button that opened it.
  useLayoutEffect(() => {
    const el = dialog.current!;
    const urls = taken.current;
    el.showModal();
    return () => {
      el.close();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const begin = async () => {
      try {
        if (!navigator.mediaDevices) throw new Error("This browser gives pages no camera");
        stream = await navigator.mediaDevices.getUserMedia({ video: device ? { deviceId: { exact: device }, ...size } : { facingMode: "environment", ...size } });
        if (closed) return stop();
        const view = video.current!;
        view.srcObject = stream;
        await view.play();
        const settings = stream.getVideoTracks()[0].getSettings();
        const all = await navigator.mediaDevices.enumerateDevices();
        if (closed) return;
        setDevices(all.filter((d) => d.kind === "videoinput").map((d) => d.deviceId));
        setLive({ id: settings.deviceId ?? "", mirrored: settings.facingMode !== "environment" });
      } catch (error) {
        if (!closed) setProblem(PROBLEMS[(error as Error).name] ?? OTHER);
      }
    };
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    void begin();
    return () => {
      closed = true;
      stop();
    };
  }, [device]);

  useEffect(() => {
    if (live) shutter.current?.focus();
  }, [live]);

  const shoot = async () => {
    if (busy.current || !live || shots.length >= room) return;
    busy.current = true;
    const file = await capture(video.current!);
    busy.current = false;
    video.current?.animate([{ opacity: 0.2 }, { opacity: 1 }], 250); // blinks like a shutter
    if (!several) {
      onClose();
      return onFiles([file]);
    }
    const url = URL.createObjectURL(file);
    taken.current.push(url);
    setShots((all) => [...all, { file, url }]);
  };
  const finish = (files: File[]) => {
    onClose();
    onFiles(files);
  };
  const next = () => {
    setLive(null);
    setDevice(devices[(devices.indexOf(live!.id) + 1) % devices.length]);
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Camera"
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[96dvh] w-[min(30rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[1.75rem] border border-line bg-surface p-4 text-left text-fg backdrop:bg-black/60 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">One item per photo</p>
        <button type="button" aria-label="Close the camera" onClick={onClose} className="grid size-11 place-items-center rounded-full transition-colors hover:bg-surface-2">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      {problem ? (
        <div className="px-2 py-10 text-center">
          <p role="alert" className="mx-auto max-w-sm leading-relaxed">
            {problem}
          </p>
          <PhotoButton multiple={several} onFiles={finish} className="mt-6">
            {several ? "Choose photos" : "Choose a photo"}
          </PhotoButton>
        </div>
      ) : (
        <>
          <div className="relative mx-auto mt-3 aspect-square max-h-[58dvh] overflow-hidden rounded-[1.25rem] bg-black">
            <video ref={video} muted playsInline className={`size-full object-cover ${live?.mirrored ? "-scale-x-100" : ""}`} />
            {!live && (
              <p role="status" className="absolute inset-0 grid place-items-center text-sm text-white">
                Starting the camera…
              </p>
            )}
            {live && devices.length > 1 && (
              <button
                type="button"
                aria-label="Switch camera"
                onClick={next}
                className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
              >
                <SwitchCamera className="size-5" aria-hidden />
              </button>
            )}
          </div>

          {several && (
            <ul aria-label="Photos taken" className="mt-3 flex h-14 items-center gap-2 overflow-x-auto">
              {shots.length === 0 && <li className="text-sm text-muted">Your photos collect here until you sort them.</li>}
              {shots.map(({ url }, i) => (
                <li key={url} className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser */}
                  <img src={url} alt="" className="size-14 rounded-xl object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setShots((all) => all.filter((s) => s.url !== url))}
                    className="absolute inset-0 grid place-items-center rounded-xl bg-black/50 text-white opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 pointer-coarse:bg-black/25 pointer-coarse:opacity-100"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={`mt-4 grid gap-2 ${several ? "grid-cols-2" : ""}`}>
            <button ref={shutter} type="button" disabled={!live || shots.length >= room} onClick={shoot} className={`${several ? quietButton : primaryButton} disabled:opacity-50`}>
              <Camera className="size-4" aria-hidden /> Take photo
            </button>
            {several && (
              <button type="button" disabled={shots.length === 0} onClick={() => finish(shots.map((s) => s.file))} className={`${primaryButton} disabled:opacity-50`}>
                Sort {shots.length || ""} {shots.length === 1 ? "photo" : "photos"}
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}

/** Opens the live camera. `room` is how many photos still fit. */
export function CameraButton({ room = 1, onFiles, children }: { room?: number; onFiles: (files: File[]) => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={quietButton}>
        <Camera className="size-4" aria-hidden /> {children}
      </button>
      {open && <CameraDialog room={room} onFiles={onFiles} onClose={() => setOpen(false)} />}
    </>
  );
}
