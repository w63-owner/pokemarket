import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  type RefObject,
} from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Modal,
  Pressable,
  View,
  type ModalProps,
} from "react-native";
import { AnimatePresence, MotiView } from "moti";
import { BlurView } from "expo-blur";
import { cn } from "@/lib/cn";
import { duration, fadeInScale, useReducedMotionSafe } from "@/lib/motion";
import { useEffectiveTheme } from "@/lib/stores/theme";
import { FormScrollView } from "./form-scroll-view";
import { Text } from "./text";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
} & Omit<ModalProps, "visible" | "onRequestClose" | "transparent">;

type DialogContextValue = {
  titleId: string;
  titleRef: RefObject<View | null>;
};

const DialogContext = createContext<DialogContextValue | null>(null);

/**
 * Modal centered dialog with a blurred backdrop (parity with the web
 * `<Dialog>` shadcn primitive). The backdrop fade and the content
 * scale-in are driven by Moti so we can rely on `AnimatePresence` for
 * the exit animation — the native `Modal` `animationType` is left at
 * `"none"` so it doesn't fight our fade.
 */
export function Dialog({
  open,
  onOpenChange,
  children,
  className,
  onShow,
  ...rest
}: DialogProps) {
  const reduceMotion = useReducedMotionSafe();
  const theme = useEffectiveTheme();
  const titleId = `dialog-${useId().replace(/:/g, "")}-title`;
  const titleRef = useRef<View>(null);

  const focusTitle = useCallback(() => {
    requestAnimationFrame(() => {
      const handle = findNodeHandle(titleRef.current);
      if (handle != null) {
        AccessibilityInfo.setAccessibilityFocus(handle);
      }
    });
  }, []);

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      onRequestClose={() => onOpenChange(false)}
      onShow={(event) => {
        focusTitle();
        onShow?.(event);
      }}
      statusBarTranslucent
      {...rest}
    >
      <AnimatePresence>
        {open ? (
          <MotiView
            key="dialog-backdrop"
            from={{ opacity: reduceMotion ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: reduceMotion ? 1 : 0 }}
            transition={{
              type: "timing",
              duration: reduceMotion ? 0 : duration.fast,
            }}
            style={{ flex: 1 }}
          >
            <BlurView
              intensity={20}
              tint={theme === "dark" ? "dark" : "default"}
              style={{ flex: 1 }}
            >
              <Pressable
                onPress={() => onOpenChange(false)}
                className="flex-1 bg-black/40 px-4"
              >
                <FormScrollView
                  bottomOffset={16}
                  style={{ flex: 1, width: "100%" }}
                  contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: "center",
                  }}
                >
                  <Pressable
                    onPress={(e) => e.stopPropagation()}
                    className="w-full py-4"
                  >
                    <MotiView
                      from={
                        reduceMotion ? fadeInScale.animate : fadeInScale.from
                      }
                      animate={fadeInScale.animate}
                      exit={
                        reduceMotion ? fadeInScale.animate : fadeInScale.exit
                      }
                      transition={{
                        type: "timing",
                        duration: reduceMotion ? 0 : duration.fast,
                      }}
                      accessibilityViewIsModal
                      accessibilityLabelledBy={titleId}
                      className={cn(
                        "w-full rounded-2xl border border-border bg-card p-6",
                        className,
                      )}
                    >
                      <DialogContext.Provider value={{ titleId, titleRef }}>
                        {children}
                      </DialogContext.Provider>
                    </MotiView>
                  </Pressable>
                </FormScrollView>
              </Pressable>
            </BlurView>
          </MotiView>
        ) : null}
      </AnimatePresence>
    </Modal>
  );
}

export function DialogHeader({ children }: { children: React.ReactNode }) {
  return <View className="mb-4 gap-1">{children}</View>;
}

export function DialogTitle({ children }: { children: React.ReactNode }) {
  const context = useContext(DialogContext);
  return (
    <View
      ref={context?.titleRef}
      nativeID={context?.titleId}
      accessible
      accessibilityRole="header"
      collapsable={false}
    >
      <Text variant="h3">{children}</Text>
    </View>
  );
}

export function DialogDescription({ children }: { children: React.ReactNode }) {
  return <Text variant="muted">{children}</Text>;
}

export function DialogFooter({ children }: { children: React.ReactNode }) {
  return <View className="mt-4 flex-row justify-end gap-2">{children}</View>;
}
