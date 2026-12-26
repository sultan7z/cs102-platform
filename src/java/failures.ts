import type { FailureReason } from './runner.ts'

/** What each failure of Java means for the student: a title, then what to do. */
export const FAILURES: Record<FailureReason, [title: string, say: string]> = {
  offline: ['Running Java needs a connection', 'Connect and run it again. Lessons, tracing and quizzes work offline.'],
  network: ['Java could not be downloaded', 'A part of Java did not arrive. Check your connection. Some networks block the download, so another network can help.'],
  start: ['Java did not start', 'The browser downloaded Java but could not start it. Close other tabs or reload the page, then run it again.'],
  lost: ['Java stopped answering', 'Java gave no result, so nobody knows yet if your code is right. Java was started again.'],
  internal: ['Java had an internal error', 'This error comes from Java in the browser, not from your code.'],
}
