// Fallback in case @types/node-cron isn't installed/resolved for some reason.
// If @types/node-cron IS present, TypeScript prefers it and this file is
// simply unused (duplicate ambient declarations for the same module don't
// conflict as long as the shapes are compatible - keeping this minimal on
// purpose).
declare module "node-cron" {
  export interface ScheduledTask {
    start(): void;
    stop(): void;
  }
  export function schedule(
    expression: string,
    task: () => void | Promise<void>,
    options?: { scheduled?: boolean; timezone?: string }
  ): ScheduledTask;
  const _default: { schedule: typeof schedule };
  export default _default;
}
