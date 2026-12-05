import { useFeedback } from "./FeedbackProvider";

/** Inline check for one copy action. Pass a message to also raise a success toast. */
export function useInlineCheck(key: string) {
  const { isCopied, markCopied } = useFeedback();
  return {
    copied: isCopied(key),
    mark: (message?: string) => markCopied(key, message),
  };
}
