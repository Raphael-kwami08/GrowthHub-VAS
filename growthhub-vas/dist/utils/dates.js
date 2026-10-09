"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addCycle = addCycle;
function addCycle(from, cycle) {
    const next = new Date(from);
    if (cycle === "daily")
        next.setDate(next.getDate() + 1);
    else if (cycle === "weekly")
        next.setDate(next.getDate() + 7);
    else
        next.setMonth(next.getMonth() + 1);
    return next;
}
//# sourceMappingURL=dates.js.map