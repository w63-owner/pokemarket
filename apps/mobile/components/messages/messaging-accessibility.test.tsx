import MockReact from "react";
import { Text as MockText, View as MockView } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import type { ConversationPreview, Message } from "@deckdealr/shared";
import { ConversationListItem } from "./conversation-list-item";
import { MessageBubble } from "./message-bubble";
import { MessageInput } from "./message-input";

const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

jest.mock("expo-image", () => ({
  Image: (props: object) => <MockView {...props} />,
}));

jest.mock("moti", () => ({
  MotiView: ({
    children,
    ...props
  }: {
    children?: MockReact.ReactNode;
    [key: string]: unknown;
  }) => <MockView {...props}>{children}</MockView>,
}));

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: MockView },
  LinearTransition: { springify: () => undefined },
}));

jest.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: undefined, isLoading: false }),
}));

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock("expo-image-manipulator", () => ({
  manipulateAsync: jest.fn(),
  SaveFormat: { JPEG: "jpeg" },
}));

jest.mock("react-native-keyboard-controller", () => ({
  useKeyboardState: () => ({ isVisible: false }),
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("@/components/ui", () => ({
  Badge: ({ children }: { children?: MockReact.ReactNode }) => (
    <MockView>{children}</MockView>
  ),
  Skeleton: (props: object) => <MockView {...props} />,
  Text: ({
    children,
    ...props
  }: {
    children?: MockReact.ReactNode;
    [key: string]: unknown;
  }) => <MockText {...props}>{children}</MockText>,
  toast: { error: jest.fn() },
}));

jest.mock("@/lib/motion", () => ({
  duration: { fast: 1 },
  fadeInUp: { animate: {} },
  staggerDelay: () => 0,
  tapScale: { animate: () => ({}), transition: {} },
  spring: { snappy: {}, stiff: {} },
  useReducedMotionSafe: () => true,
}));

jest.mock("@/lib/haptics", () => ({ haptic: jest.fn() }));
jest.mock("@/lib/theme-colors", () => ({
  useThemeColors: () => ({
    mutedForeground: "#666",
    primaryForeground: "#fff",
  }),
}));
jest.mock("@/lib/api/conversations", () => ({
  getMessageAttachmentSignedUrl: jest.fn(),
}));
jest.mock("@/hooks/use-conversation-thread", () => ({
  getReplySnapshot: () => null,
}));
jest.mock("./quoted-message", () => ({
  QuotedMessage: () => <MockView testID="quoted-message" />,
}));

describe("messaging accessibility", () => {
  it("announces the participant and unread count on a conversation", () => {
    const conversation = {
      id: "conversation-1",
      other_user: { id: "user-2", username: "Misty" },
      listing: {
        id: "listing-1",
        title: "Dracaufeu",
        cover_image_url: null,
      },
      last_message: {
        sender_id: "user-2",
        content: "Bonjour",
        message_type: "text",
        created_at: "2026-12-20T09:00:00.000Z",
      },
      unread_count: 2,
      transaction_status: null,
    } as unknown as ConversationPreview;

    const screen = render(
      <ConversationListItem
        conversation={conversation}
        currentUserId="user-1"
        index={0}
      />,
    );

    const item = screen.getByRole("button", {
      name: /Conversation avec Misty, Dracaufeu, 2 messages non lus, Bonjour/,
    });
    fireEvent.press(item);
    expect(mockPush).toHaveBeenCalledWith("/inbox/conversation-1");
  });

  it("exposes reply send and cancel controls with busy state", () => {
    const onCancelReply = jest.fn();
    const screen = render(
      <MessageInput
        onSend={jest.fn()}
        disabled
        replyingTo={{
          id: "message-1",
          content: "Question",
          sender_id: "user-2",
          message_type: "text",
        }}
        onCancelReply={onCancelReply}
        currentUserId="user-1"
        otherUsername="Misty"
      />,
    );

    const send = screen.getByRole("button", {
      name: "Envoi de la réponse en cours",
    });
    expect(send.props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });

    fireEvent.press(
      screen.getByRole("button", { name: "Annuler la réponse à Misty" }),
    );
    expect(onCancelReply).toHaveBeenCalledTimes(1);
  });

  it("offers a screen-reader action equivalent to a long press", () => {
    const onLongPress = jest.fn();
    const message = {
      id: "message-1",
      sender_id: "user-2",
      content: "Bonjour",
      message_type: "text",
      created_at: "2026-12-20T09:00:00.000Z",
      read_at: null,
      metadata: null,
    } as unknown as Message;

    const screen = render(
      <MessageBubble
        message={message}
        isOwn={false}
        currentUserId="user-1"
        otherUsername="Misty"
        onLongPress={onLongPress}
      />,
    );

    const bubble = screen.getByRole("button", { name: /Misty, Bonjour/ });
    expect(bubble.props.accessibilityActions).toContainEqual({
      name: "showActions",
      label: "Afficher les actions du message",
    });

    fireEvent(bubble, "accessibilityAction", {
      nativeEvent: { actionName: "showActions" },
    });
    expect(onLongPress).toHaveBeenCalledWith(message);
  });
});
