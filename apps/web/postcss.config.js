import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

// Fontsource's latin-ext (and other extra) faces also claim the single points U+0, U+D, U+20 and U+A0 — blank space —
// so every page with a word on it downloaded each face twice: ~110–190 KB of extra font on a phone (measured
// 1 Jan 2027), for letters the shop never prints. Without those points the extra file comes only for a real
// ā, ł or ₹ (a buyer's own currency). Ranges such as the latin face's U+20-7E are left alone. (The src is already
// a Vite placeholder here, so the file name cannot tell the faces apart.)
const SPACE_POINT = /^U\+(0|D|20|A0)$/i;
export const spaceOnlyInLatinFaces = {
	postcssPlugin: 'space-only-in-latin-faces',
	Declaration: {
		'unicode-range': (decl) => {
			const kept = decl.value.split(',').map((part) => part.trim()).filter((part) => !SPACE_POINT.test(part));
			if (kept.length) decl.value = kept.join(', ');
		},
	},
};

export default {
	plugins: [tailwindcss, autoprefixer, spaceOnlyInLatinFaces],
};
