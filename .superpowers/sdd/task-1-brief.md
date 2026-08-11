### Task 1: Scaffold Vite React TS + Vitest + theme shell

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/theme.css`, `src/vite-env.d.ts`
- Modify: `README.md` (dev commands)
- Test: `src/App.test.tsx` (smoke)

**Interfaces:**
- Consumes: none
- Produces: runnable `npm run dev` / `npm test`; App renders placeholder tabs

- [ ] **Step 1: Scaffold with npm create**

Run from `D:\project\ootd-closet` (keep existing `docs/` and `README.md`):

```powershell
npm create vite@latest . -- --template react-ts
npm install
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

If create-vite refuses non-empty dir, manually add the same files Vite would generate, then `npm install`.

- [ ] **Step 2: Configure Vitest in `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
```

Create `src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 3: Theme + App shell**

`src/styles/theme.css`:

```css
:root {
  --bg: #eef1f4;
  --surface: #f7f8fa;
  --text: #2a3140;
  --muted: #6b7385;
  --accent: #7a9bb8;
  --accent-soft: #d5e3ef;
  --radius: 16px;
  --font-display: "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-body: "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: var(--font-body);
  background: var(--bg);
  color: var(--text);
}
#root { min-height: 100dvh; }
.app-shell {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--surface);
}
.app-main { flex: 1; padding: 16px 16px 80px; }
```

`src/App.tsx` — three placeholder panels + bottom labels 衣橱/今日/我的 (full TabBar in Task 4).

- [ ] **Step 4: Smoke test**

```tsx
// src/App.test.tsx
import { render, screen } from '@testing-library/react'
import App from './App'

test('shows tab labels', () => {
  render(<App />)
  expect(screen.getByText('衣橱')).toBeInTheDocument()
  expect(screen.getByText('今日')).toBeInTheDocument()
  expect(screen.getByText('我的')).toBeInTheDocument()
})
```

Run: `npm test`  
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add -A
git commit -m "chore: scaffold Vite React TS with Vitest and theme"
```

---

