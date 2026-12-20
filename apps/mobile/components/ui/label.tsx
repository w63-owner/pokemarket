import type { TextProps } from "react-native";
import { Text } from "./text";
import { cn } from "@/lib/cn";

export type LabelProps = TextProps & {
  /**
   * Stable identifier consumed by a companion Input's `labelledBy` prop.
   * `id` is mirrored to `nativeID` for native accessibility services.
   */
  id?: string;
};

export function Label({
  children,
  className,
  id,
  nativeID,
  ...rest
}: LabelProps) {
  return (
    <Text
      nativeID={nativeID ?? id}
      className={cn("text-sm font-medium text-foreground", className)}
      {...rest}
    >
      {children}
    </Text>
  );
}
