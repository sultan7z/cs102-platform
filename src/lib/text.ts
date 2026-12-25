export const plainQuotes = (text: string) => text.replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u2013\u2014]/g, '--').replace(/\u2026/g, '...')
