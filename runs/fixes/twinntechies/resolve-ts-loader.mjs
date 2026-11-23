export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith('.') && !/\.(?:mjs|cjs|js|ts)$/.test(specifier)) {
      for (const extension of ['.ts', '.js']) {
        try {
          return await nextResolve(specifier + extension, context);
        } catch {}
      }
    }
    throw error;
  }
}
