import type { Topic } from '../types.ts'
import { guide } from './guide.ts'
import { bugs, problems } from './practice.ts'
import { lesson, quiz, traces } from './learn.ts'

export const topic: Topic = { id: 'collections', lesson, quiz, traces, bugs, problems, guide }
