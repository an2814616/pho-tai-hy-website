/** Đổi chỗ phần tử `id` với phần tử kề trên/dưới; trả về thứ tự id mới hoặc `null` nếu không đổi. */
export function moveInOrder(ids: string[], id: string, direction: "up" | "down"): string[] | null {
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** displayOrder cách nhau 10 để sau này chèn giữa dễ dàng. */
export const ORDER_STEP = 10;
