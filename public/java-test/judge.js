export function judge(expected, result) {
  if (expected.compileErrors) {
    const actual = result.diagnostics.filter((d) => d.severity === 'error').map((d) => `${d.fileName}:${d.lineNumber}: ${d.message.split('\n')[0]}`).join('\n');
    return { pass: !result.run && actual === expected.compileErrors, expected: expected.compileErrors, actual };
  }
  if (!result.run) return { pass: false, expected: expected.stdout, actual: JSON.stringify(result.diagnostics) };
  const { stdout, stderr, error, timedOut } = result.run;
  const ended = expected.neverEnds ? timedOut : !timedOut && expected.fails === !!(error || stderr);
  return { pass: stdout === expected.stdout && ended, expected: expected.stdout, actual: stdout + (stderr || error || '') };
}
