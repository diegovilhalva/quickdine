
export const parseDateLocal = (dateStr: string): Date => {
    const [year, month, day] = dateStr.split("T")[0].split("-").map(Number);
    return new Date(year, month - 1, day);
};

export const formatDateShort = (dateStr: string): string => {
    return parseDateLocal(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};