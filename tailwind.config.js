/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 模板色卡：深蓝灰 / 浅蓝灰 / 米白 / 浅绿 / 深绿灰
        slateblue: {
          50: '#f2f5f8',
          100: '#e4eaef',
          200: '#c9d5df',
          300: '#a7b7c6',
          400: '#8197ab',
          500: '#64819c',
          600: '#5e7892',
          700: '#4e647b',
          800: '#3e5266',
          900: '#2c3b4a',
        },
        sage: {
          50: '#f4f7f0',
          100: '#e8efe0',
          200: '#d5e3c5',
          300: '#cddcaa',
          400: '#bdcfaa',
          500: '#a4bd8c',
          600: '#8e9e83',
          700: '#728364',
          800: '#5b6b50',
          900: '#43513a',
        },
        // 兼容旧代码：brand 指向深蓝灰主色
        brand: {
          50: '#f2f5f8',
          100: '#e4eaef',
          200: '#c9d5df',
          300: '#a7b7c6',
          400: '#8197ab',
          500: '#64819c',
          600: '#5e7892',
          700: '#4e647b',
          800: '#3e5266',
          900: '#2c3b4a',
        },
        // 兼容旧代码：ink 指向深蓝灰文字色
        ink: {
          50: '#f5f7f9',
          100: '#eef2f5',
          200: '#dde5ec',
          300: '#c9d5df',
          400: '#8197ab',
          500: '#64819c',
          600: '#5e7892',
          700: '#4e647b',
          800: '#3e5266',
          900: '#2c3b4a',
        },
        // 兼容旧代码：cream 指向米白
        cream: {
          50: '#fbf9f3',
          100: '#f6f2e8',
          200: '#ebe5d7',
          300: '#ded5c2',
          400: '#cfc2a8',
          500: '#c2b28f',
        },
        // 工具背景改为纯白（需求：UI 背景 #FFFFFF）
        paper: '#FFFFFF',
      },
      boxShadow: {
        card: '0 2px 12px rgba(94, 120, 146, 0.08), 0 1px 2px rgba(94, 120, 146, 0.05)',
        float: '0 12px 32px rgba(44, 59, 74, 0.18)',
      },
      keyframes: {
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '70%': { transform: 'scale(1.6)', opacity: '0' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        pulseRing: 'pulseRing 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
