/**
 * Deep-merges a locale's translated overrides over the complete English dictionary.
 * This keeps new locale dictionaries small and avoids copying English strings into
 * every locale file. Translated values always win; missing values fall back to English.
 */
type MessageTree = { [key: string]: string | MessageTree };

function isMessageTree(value: unknown): value is MessageTree {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function mergeMessages(
  base: MessageTree,
  overrides: MessageTree,
): MessageTree {
  const merged: MessageTree = { ...base };

  for (const [key, overrideValue] of Object.entries(overrides)) {
    const baseValue = merged[key];
    if (isMessageTree(baseValue) && isMessageTree(overrideValue)) {
      merged[key] = mergeMessages(baseValue, overrideValue);
    } else {
      merged[key] = overrideValue;
    }
  }

  return merged;
}
