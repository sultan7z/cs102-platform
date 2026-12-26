/**
 * Which concepts an exercise trains: "main ones + others that it also uses".
 * A main concept gets the full weight of an answer. The others get a small part and can never prove a concept alone.
 * Decided by reading each exercise. A test checks that every exercise is here once and that every id exists.
 */
export const conceptMap: Record<string, Record<string, string>> = {
  'cs101-review': {
    c1: 'int-division', c2: 'parameter-passing', c3: 'string-equality',
    q1: 'expressions', q2: 'expressions', q3: 'loops', q4: 'string-methods', q5: 'methods-return', q6: 'array-references', q7: 'array-basics',
    t1: 'int-division', t2: 'loops', t3: 'parameter-passing + array-references', t4: 'string-equality', t5: 'methods-return + expressions',
    b1: 'int-division + array-basics', b2: 'string-equality + array-basics', b3: 'string-methods + loops', b4: 'loops methods-return',
    p1: 'int-division methods-return', p2: 'string-methods + loops', p3: 'array-basics + loops', p4: 'loops + methods-return', p5: 'string-methods string-equality', p6: 'array-basics + parameter-passing', p7: 'console-input loops + int-division', p8: 'string-methods loops',
  },
  'arrays-2d': {
    c1: '2d-create + 2d-traverse', c2: '2d-jagged 2d-traverse', c3: '2d-rows + array-references',
    q1: '2d-create', q2: '2d-create + 2d-jagged', q3: '2d-create', q4: '2d-index-patterns', q5: '2d-traverse', q6: '2d-rows', q7: '2d-create + 2d-traverse',
    t1: '2d-traverse', t2: '2d-jagged 2d-create', t3: '2d-index-patterns + 2d-traverse', t4: '2d-rows + parameter-passing', t5: '2d-traverse + methods-return',
    b1: '2d-traverse', b2: '2d-index-patterns', b3: '2d-create', b4: '2d-traverse',
    p1: '2d-jagged 2d-traverse', p2: '2d-rows 2d-index-patterns', p3: '2d-create 2d-traverse', p4: '2d-traverse 2d-rows', p5: '2d-index-patterns 2d-create', p6: '2d-index-patterns', p7: '2d-index-patterns + 2d-traverse', p8: '2d-index-patterns 2d-traverse',
  },
  'class-design-1': {
    c1: 'classes-objects', c2: 'default-constructor', c3: 'constructors constructor-overloading',
    q1: 'object-references + parameter-passing', q2: 'default-values', q3: 'default-values variable-scope', q4: 'constructor-overloading', q5: 'object-references', q6: 'default-values', q7: 'class-diagrams',
    t1: 'constructor-overloading constructors + default-values', t2: 'object-references', t3: 'objects-in-arrays + classes-objects', t4: 'variable-scope + classes-objects', t5: 'composition constructors',
    b1: 'default-constructor constructors', b2: 'variable-scope constructors', b3: 'objects-in-arrays default-values', b4: 'object-references',
    p1: 'classes-objects constructors', p2: 'classes-objects', p3: 'constructor-overloading', p4: 'object-references classes-objects', p5: 'classes-objects constructors', p6: 'objects-in-arrays classes-objects + int-division', p7: 'objects-in-arrays composition', p8: 'object-references constructors',
  },
  'class-design-2': {
    c1: 'static-fields', c2: 'access-modifiers encapsulation', c3: 'abstract-classes',
    q1: 'constructor-this-call', q2: 'access-modifiers + getters-setters', q3: 'static-methods', q4: 'to-string + overriding-basics', q5: 'static-fields', q6: 'getters-setters encapsulation', q7: 'abstract-classes',
    t1: 'static-fields + static-methods', t2: 'constructor-this-call', t3: 'getters-setters encapsulation + to-string', t4: 'abstract-classes overriding-basics + static-fields', t5: 'initialization-order + static-fields',
    b1: 'this-keyword', b2: 'static-fields', b3: 'getters-setters this-keyword', b4: 'overriding-basics abstract-classes + method-overloading',
    p1: 'getters-setters encapsulation + this-keyword', p2: 'static-fields static-methods', p3: 'to-string constructor-this-call this-keyword', p4: 'encapsulation static-methods getters-setters', p5: 'abstract-classes overriding-basics', p6: 'encapsulation + objects-in-arrays', p7: 'abstract-classes overriding-basics to-string + superclass-arrays', p8: 'encapsulation static-fields',
  },
  'inheritance-1': {
    c1: 'constructor-order', c2: 'is-a-has-a', c3: 'inherited-private',
    q1: 'super-method method-overriding', q2: 'super-constructor + default-constructor', q3: 'object-class', q4: 'object-class', q5: 'method-overriding + dynamic-dispatch', q6: 'super-constructor', q7: 'super-method',
    t1: 'constructor-order super-constructor', t2: 'method-overriding super-method', t3: 'super-constructor constructor-order', t4: 'field-hiding', t5: 'super-method inherited-private',
    b1: 'super-constructor', b2: 'inheritance-basics method-overriding', b3: 'super-method object-class + to-string', b4: 'method-overriding inherited-private',
    p1: 'inheritance-basics super-constructor', p2: 'method-overriding super-method', p3: 'super-method super-constructor + to-string', p4: 'super-method inherited-private', p5: 'inheritance-basics super-constructor method-overriding', p6: 'inherited-private super-method', p7: 'inheritance-basics super-method + static-fields', p8: 'method-overriding inheritance-basics',
  },
  'inheritance-2': {
    c1: 'dynamic-dispatch superclass-references', c2: 'superclass-references', c3: 'instanceof',
    q1: 'dynamic-dispatch field-hiding', q2: 'protected-access access-modifiers', q3: 'method-overloading', q4: 'instanceof + superclass-arrays', q5: 'final-methods', q6: 'dynamic-dispatch', q7: 'hierarchy-design',
    t1: 'superclass-arrays dynamic-dispatch', t2: 'instanceof + superclass-arrays', t3: 'protected-access super-method', t4: 'method-overloading dynamic-dispatch field-hiding', t5: 'constructor-order dynamic-dispatch + default-values',
    b1: 'protected-access', b2: 'variable-scope protected-access', b3: 'equals-method method-overloading', b4: 'downcasting instanceof',
    p1: 'superclass-arrays dynamic-dispatch', p2: 'instanceof superclass-arrays', p3: 'protected-access method-overriding', p4: 'equals-method', p5: 'hierarchy-design superclass-arrays instanceof', p6: 'protected-access hierarchy-design dynamic-dispatch', p7: 'hierarchy-design superclass-arrays', p8: 'instanceof hierarchy-design + to-string',
  },
  polymorphism: {
    c1: 'downcasting', c2: 'interfaces', c3: 'comparable',
    q1: 'runtime-type', q2: 'interfaces', q3: 'comparator', q4: 'default-methods', q5: 'functional-interfaces', q6: 'abstract-references', q7: 'interface-references',
    t1: 'downcasting runtime-type + dynamic-dispatch', t2: 'interface-references interfaces', t3: 'comparable', t4: 'comparator comparable', t5: 'abstract-references default-methods + instanceof',
    b1: 'interfaces', b2: 'comparator', b3: 'comparable', b4: 'method-overloading default-methods interface-references',
    p1: 'abstract-references abstract-classes', p2: 'interfaces', p3: 'comparable', p4: 'runtime-type instanceof downcasting', p5: 'comparator', p6: 'functional-interfaces', p7: 'abstract-references comparable interfaces + to-string', p8: 'comparator',
  },
  collections: {
    c1: 'arraylist', c2: 'treeset choosing-collections', c3: 'hashmap',
    q1: 'priority-queue', q2: 'sorting-searching', q3: 'linkedlist choosing-collections', q4: 'treeset', q5: 'iterators', q6: 'sorting-searching arraylist + object-references', q7: 'choosing-collections hashmap', q8: 'iterators', q9: 'arrays-to-lists', q10: 'sets',
    g1: 'choosing-collections', g2: 'choosing-collections', g3: 'choosing-collections', g4: 'choosing-collections', g5: 'choosing-collections', g6: 'choosing-collections', g7: 'choosing-collections', g8: 'choosing-collections', g9: 'choosing-collections', g10: 'choosing-collections + sets',
    t1: 'arraylist + arrays-to-lists', t2: 'hashmap', t3: 'priority-queue + lambdas', t4: 'iterators', t5: 'treeset sets + comparator', t6: 'linkedlist',
    b1: 'arrays-to-lists', b2: 'hashmap', b3: 'removing-elements', b4: 'sorting-searching', b5: 'hash-code sets',
    p1: 'removing-elements iterators', p2: 'sets', p3: 'arraylist', p4: 'hashmap', p5: 'sorting-searching arraylist', p6: 'priority-queue comparable', p7: 'iterators removing-elements', p8: 'linkedlist', p9: 'hashmap arraylist', p10: 'hash-code equals-method treeset + comparable',
  },
  generics: {
    c1: 'generic-classes + arrays-to-lists', c2: 'generic-methods', c3: 'generic-inheritance',
    q1: 'generic-classes + expressions', q2: 'type-erasure', q3: 'wildcards', q4: 'generic-methods', q5: 'bounded-types', q6: 'type-erasure + static-fields', q7: 'type-erasure generic-methods',
    t1: 'generic-classes', t2: 'generic-methods', t3: 'bounded-types generic-classes', t4: 'wildcards generic-methods', t5: 'linked-nodes generic-classes',
    b1: 'generic-methods', b2: 'type-erasure + arraylist', b3: 'generic-classes + equals-method', b4: 'bounded-types comparable',
    p1: 'generic-classes', p2: 'generic-classes', p3: 'generic-methods', p4: 'bounded-types', p5: 'generic-classes + arraylist', p6: 'wildcards', p7: 'linked-nodes', p8: 'bounded-types generic-classes',
  },
  'exceptions-files-lambdas': {
    c1: 'finally-block try-catch', c2: 'checked-exceptions', c3: 'lambdas',
    q1: 'finally-block', q2: 'try-catch', q3: 'file-writing', q4: 'checked-exceptions throwing', q5: 'lambdas-collections', q6: 'try-catch throwing', q7: 'lambdas',
    t1: 'try-catch finally-block', t2: 'try-catch', t3: 'file-writing file-reading', t4: 'lambdas', t5: 'throwing finally-block',
    b1: 'checked-exceptions', b2: 'file-writing', b3: 'try-catch', b4: 'lambdas-collections', b5: 'file-reading',
    p1: 'try-catch', p2: 'throwing + encapsulation', p3: 'file-writing file-reading', p4: 'throwing checked-exceptions', p5: 'file-reading try-catch', p6: 'lambdas', p7: 'lambdas-collections', p8: 'file-reading file-writing + hashmap', p9: 'file-writing file-reading + lambdas-collections',
  },
}
