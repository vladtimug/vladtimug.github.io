// Runs Python in the reader's browser with Pyodide (CPython compiled to WebAssembly).
// Nothing is downloaded until the first call to runPython, and the interpreter is
// loaded once and reused by every runner on the page.
const BASE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

type Pyodide = {
	loadPackage(name: string): Promise<void>;
	runPythonAsync(code: string, options?: { globals: unknown }): Promise<unknown>;
	setStdout(options: { batched: (line: string) => void }): void;
	setStderr(options: { batched: (line: string) => void }): void;
	globals: { get(name: string): () => unknown };
};

let instance: Promise<Pyodide> | null = null;

function getPyodide(): Promise<Pyodide> {
	instance ??= (async () => {
		const { loadPyodide } = await import(/* @vite-ignore */ BASE + 'pyodide.mjs');
		const py: Pyodide = await loadPyodide({ indexURL: BASE });
		await py.loadPackage('numpy');
		return py;
	})().catch((e) => {
		instance = null; // allow a retry after a network failure
		throw e;
	});
	return instance;
}

export async function runPython(code: string): Promise<{ output: string; error: string | null }> {
	const py = await getPyodide();
	let output = '';
	py.setStdout({ batched: (line) => (output += line + '\n') });
	py.setStderr({ batched: (line) => (output += line + '\n') });
	try {
		// a fresh namespace per run, so runs do not leak variables into each other
		await py.runPythonAsync(code, { globals: py.globals.get('dict')() });
		return { output, error: null };
	} catch (e) {
		const message = e instanceof Error ? e.message : String(e);
		const at = message.indexOf('File "<exec>"');
		return {
			output,
			error: at >= 0 ? `Traceback (most recent call last):\n  ${message.slice(at)}` : message
		};
	}
}
