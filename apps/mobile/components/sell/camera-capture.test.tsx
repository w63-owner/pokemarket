import MockReact from "react";
import {
  Pressable as MockPressable,
  Text as MockText,
  View as MockView,
} from "react-native";
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react-native";

import { CameraCapture } from "./camera-capture";

const mockTakePictureAsync = jest.fn();
const mockManipulateAsync = jest.fn();

jest.mock("expo-camera", () => {
  return {
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
    CameraView: MockReact.forwardRef(function MockCameraView(
      _props: object,
      ref: MockReact.ForwardedRef<{
        takePictureAsync: typeof mockTakePictureAsync;
      }>,
    ) {
      MockReact.useImperativeHandle(ref, () => ({
        takePictureAsync: mockTakePictureAsync,
      }));
      return <MockView testID="camera-view" />;
    }),
  };
});

jest.mock("expo-image-manipulator", () => ({
  manipulateAsync: (...args: unknown[]) => mockManipulateAsync(...args),
  SaveFormat: { JPEG: "jpeg" },
}));

jest.mock("expo-image", () => ({
  Image: (props: object) => <MockView testID="photo-preview" {...props} />,
}));

jest.mock("moti", () => ({
  MotiView: ({ children }: { children?: MockReact.ReactNode }) => (
    <MockView>{children}</MockView>
  ),
  AnimatePresence: ({ children }: { children: MockReact.ReactNode }) =>
    children,
}));

jest.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onPress,
  }: {
    children?: MockReact.ReactNode;
    onPress?: () => void;
  }) => <MockPressable onPress={onPress}>{children}</MockPressable>,
}));

jest.mock("@/components/ui/text", () => ({
  Text: ({ children }: { children?: MockReact.ReactNode }) => (
    <MockText>{children}</MockText>
  ),
}));

jest.mock("./camera-overlay", () => ({
  CameraOverlay: () => <MockView />,
  getOverlayCropRatios: () => ({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  }),
}));

describe("CameraCapture", () => {
  jest.setTimeout(20_000);

  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockTakePictureAsync.mockResolvedValue({
      uri: "file://raw.jpg",
      width: 1200,
      height: 1600,
    });
    mockManipulateAsync.mockResolvedValue({
      uri: "file://preview.jpg",
      base64: "encoded",
      width: 1200,
      height: 1600,
    });
  });

  it("shows a local preview before returning the photo", async () => {
    const onCapture = jest.fn();
    const screen = render(
      <CameraCapture open onClose={jest.fn()} onCapture={onCapture} />,
    );

    expect(screen.getByTestId("camera-view")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Prendre la photo"));

    await waitFor(
      () => {
        expect(screen.getByTestId("photo-preview")).toBeTruthy();
      },
      { timeout: 10_000 },
    );
    expect(onCapture).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Reprendre la photo")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("Utiliser cette photo"));

    expect(onCapture).toHaveBeenCalledWith({
      uri: "file://preview.jpg",
      base64: "encoded",
      width: 1200,
      height: 1600,
      contentType: "image/jpeg",
    });
  });

  it("returns to the camera when the user retakes the photo", async () => {
    const screen = render(
      <CameraCapture open onClose={jest.fn()} onCapture={jest.fn()} />,
    );

    expect(screen.getByTestId("camera-view")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Prendre la photo"));
    await waitFor(
      () => expect(screen.getByTestId("photo-preview")).toBeTruthy(),
      { timeout: 10_000 },
    );

    fireEvent.press(screen.getByLabelText("Reprendre la photo"));

    expect(screen.getByTestId("camera-view")).toBeTruthy();
    expect(screen.getByLabelText("Prendre la photo")).toBeTruthy();
  });
});
