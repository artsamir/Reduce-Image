const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Multer setup for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Helper: parse size string (e.g., '1mb', '500kb')
function parseTargetSize(sizeStr) {
	if (!sizeStr) return null;
	const match = sizeStr.match(/(\d+(?:\.\d+)?)(mb|kb)/i);
	if (!match) return null;
	let size = parseFloat(match[1]);
	if (match[2].toLowerCase() === 'mb') size *= 1024 * 1024;
	else size *= 1024;
	return Math.round(size);
}

// POST /api/compress-image
app.post('/api/compress-image', upload.single('image'), async (req, res) => {
	try {
		const { quality, width, height, targetSize } = req.body;
		const file = req.file;
		if (!file) return res.status(400).json({ error: 'No image uploaded.' });

		let img = sharp(file.buffer);
		const meta = await img.metadata();

		// Resize if width/height provided
		let resizeOptions = {};
		if (width) resizeOptions.width = parseInt(width);
		if (height) resizeOptions.height = parseInt(height);
		if (resizeOptions.width || resizeOptions.height) {
			img = img.resize(resizeOptions);
		}

		// Quality (for JPEG/WEBP/AVIF)
		let format = meta.format;
		let q = quality ? Math.max(1, Math.min(100, parseInt(quality) * 10)) : 80;
		let outputOptions = {};
		if (format === 'jpeg' || format === 'jpg') outputOptions.quality = q;
		if (format === 'webp') outputOptions.quality = q;
		if (format === 'avif') outputOptions.quality = q;

		// Try to compress to target size (iterate quality)
		let buffer = await img.toFormat(format, outputOptions).toBuffer();
		const maxSize = parseTargetSize(targetSize);
		if (maxSize && buffer.length > maxSize && (format === 'jpeg' || format === 'jpg' || format === 'webp')) {
			let minQ = 10, maxQ = q, best = buffer;
			for (let i = 0; i < 7; i++) {
				let midQ = Math.round((minQ + maxQ) / 2);
				let buf = await img.toFormat(format, { quality: midQ }).toBuffer();
				if (buf.length <= maxSize) {
					best = buf;
					minQ = midQ + 1;
				} else {
					maxQ = midQ - 1;
				}
			}
			buffer = best;
		}

		res.set('Content-Type', file.mimetype);
		res.send(buffer);
	} catch (err) {
		res.status(500).json({ error: 'Compression failed', details: err.message });
	}
});

app.get("/", (req, res) => {
  res.send("Image Compressor Backend is running ✅");
});


app.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});