"use client";

import {
  type KeyboardEventHandler,
  type ReactNode,
  useEffect,
  useRef,
} from "react";

export type ModalDialogVariant = "modal" | "drawer" | "sheet";

export interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  dismissible?: boolean;
  variant?: ModalDialogVariant;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  onKeyDown?: KeyboardEventHandler<HTMLDialogElement>;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ModalDialogVariant, string> = {
  modal: "fc-dialog",
  drawer: "fc-drawer-dialog",
  sheet: "fc-sheet-dialog",
};

function isPointerOutsideRect(
  event: PointerEvent,
  dialog: HTMLDialogElement,
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export default function ModalDialog({
  isOpen,
  onClose,
  dismissible = true,
  variant = "modal",
  ariaLabelledBy,
  ariaLabel,
  ariaDescribedBy,
  onKeyDown,
  className = "",
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);

  useEffect(() => {
    onCloseRef.current = onClose;
    dismissibleRef.current = dismissible;
  }, [onClose, dismissible]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    let isCleaningUp = false;
    let pressedOutside = false;

    if (!dialog.open) {
      dialog.showModal();
      window.dispatchEvent(new Event("fc:modal-change"));
    }

    const handleCancel = (event: Event) => {
      if (!dismissibleRef.current) {
        event.preventDefault();
      }
    };

    const handleClose = () => {
      dialog.returnValue = "";
      if (!isCleaningUp && !dialog.open) {
        onCloseRef.current();
      }
      window.dispatchEvent(new Event("fc:modal-change"));
    };

    const needsLightDismissFallback = !(
      "closedBy" in HTMLDialogElement.prototype
    );

    const handlePointerDown = (event: PointerEvent) => {
      if (!dismissibleRef.current) {
        pressedOutside = false;
        return;
      }
      pressedOutside = isPointerOutsideRect(event, dialog);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (
        dismissibleRef.current &&
        pressedOutside &&
        isPointerOutsideRect(event, dialog)
      ) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);

    if (needsLightDismissFallback) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      isCleaningUp = true;
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
      if (needsLightDismissFallback) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
      if (dialog.open) {
        dialog.close();
      }
      window.dispatchEvent(new Event("fc:modal-change"));
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const closedByProps = {
    closedby: dismissible ? "any" : "none",
  } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      data-lenis-prevent
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      onKeyDown={onKeyDown}
      className={`${VARIANT_CLASSES[variant]}${className ? ` ${className}` : ""}`}
      {...closedByProps}
    >
      {children}
    </dialog>
  );
}
