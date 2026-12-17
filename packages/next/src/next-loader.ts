interface NextLoaderContext {
  callback(error: Error | null, content?: Buffer | string): void;
  resource?: string;
  resourcePath?: string;
}

function nextLoader(this: NextLoaderContext, source: Buffer | string): void {
  const resource = this.resourcePath ?? this.resource;
  if (resource !== undefined) this.resource = resource;
  this.callback(null, source);
}

export default nextLoader;
