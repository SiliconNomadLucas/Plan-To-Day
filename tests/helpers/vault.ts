function gate() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release: () => release() };
}

class FakeAdapter {
  files = new Map<string, string>();
  folders = new Set<string>();
  failNextWrite = false;
  failNextDatabaseWrite = false;
  beforeRead?: (path: string) => Promise<void>;
  beforeWrite?: (path: string, content: string) => Promise<void>;

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.folders.has(path) || [...this.files.keys()].some(file => file.startsWith(path + "/"));
  }

  async read(path: string): Promise<string> {
    const content = this.files.get(path);
    if (content === undefined) throw new Error(`Missing file: ${path}`);
    await this.beforeRead?.(path);
    return content;
  }

  async write(path: string, content: string): Promise<void> {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error("simulated write failure");
    }
    await this.beforeWrite?.(path, content);
    if (path.startsWith("todo/tasks/") && this.failNextDatabaseWrite) {
      this.failNextDatabaseWrite = false;
      throw new Error("simulated database write failure");
    }
    this.files.set(path, content);
  }

  async process(path: string, change: (raw: string) => string) {
    await this.write(path, change(await this.read(path)));
  }

  async mkdir(path: string) {
    this.folders.add(path);
  }

  async rename(path: string, to: string) {
    for (const [file, raw] of [...this.files]) {
      if (!file.startsWith(path + "/")) continue;
      this.files.set(to + file.slice(path.length), raw);
      this.files.delete(file);
    }
    this.folders.delete(path);
    this.folders.add(to);
  }

  async rmdir(path: string, recursive: boolean) {
    if (recursive) throw new Error("Unexpected recursive delete");
    this.folders.delete(path);
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
  }

  async list(path: string): Promise<{ files: string[]; folders: string[] }> {
    const child = (name: string) => name.slice(0, name.lastIndexOf("/")) === path;
    return { files: [...this.files.keys()].filter(child), folders: [...this.folders].filter(child) };
  }

  pauseRead() {
    const started = gate();
    const proceed = gate();
    this.beforeRead = async (path) => {
      if (!path.startsWith("todo/tasks/")) return;
      this.beforeRead = undefined;
      started.release();
      await proceed.promise;
    };
    return { started: started.promise, release: proceed.release };
  }

  pauseWrite(target = "todo/tasks/") {
    const started = gate();
    const proceed = gate();
    this.beforeWrite = async (path) => {
      if (!path.startsWith(target)) return;
      this.beforeWrite = undefined;
      started.release();
      await proceed.promise;
    };
    return { started: started.promise, release: proceed.release };
  }
}

export class FakeVault {
  adapter = new FakeAdapter();
  folders = this.adapter.folders;

  async createFolder(path: string): Promise<void> {
    this.folders.add(path);
  }

  getAbstractFileByPath(path: string): { path: string } | null {
    return this.adapter.files.has(path) ? { path } : null;
  }

  async read(file: { path: string }): Promise<string> {
    return this.adapter.read(file.path);
  }

  async delete(file: { path: string }) { await this.adapter.remove(file.path); }

  async create(path: string, content: string): Promise<void> {
    if (this.adapter.files.has(path)) throw new Error("file exists");
    await this.adapter.write(path, content);
  }

  async modify(file: { path: string }, content: string): Promise<void> {
    await this.adapter.write(file.path, content);
  }
}
