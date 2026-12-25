import type { Topic } from './types.ts'
import { topic as cs101Review } from './cs101-review/index.ts'
import { topic as arrays2d } from './arrays-2d/index.ts'
import { topic as classDesign1 } from './class-design-1/index.ts'
import { topic as classDesign2 } from './class-design-2/index.ts'
import { topic as inheritance1 } from './inheritance-1/index.ts'
import { topic as inheritance2 } from './inheritance-2/index.ts'
import { topic as polymorphism } from './polymorphism/index.ts'
import { topic as collections } from './collections/index.ts'
import { topic as generics } from './generics/index.ts'
import { topic as exceptionsFilesLambdas } from './exceptions-files-lambdas/index.ts'

export const topics: Topic[] = [cs101Review, arrays2d, classDesign1, classDesign2, inheritance1, inheritance2, polymorphism, collections, generics, exceptionsFilesLambdas]
