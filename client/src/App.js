import React, { useRef, useState } from 'react';

import axios from 'axios';

const API_BASE = "http://compressimage.us-east-1.elasticbeanstalk.com";

const sizeOptions = [
	{ label: 'Original', value: '' },
	{ label: '320 x 240 px', value: '320x240' },
	{ label: '400 x 300 px', value: '400x300' },
	{ label: '640 x 480 px', value: '640x480' },
	{ label: '800 x 600 px', value: '800x600' },
	{ label: '800 x 800 px', value: '800x800' },
	{ label: '1024 x 768 px', value: '1024x768' },
	{ label: '1280 x 720 px', value: '1280x720' },
	{ label: '1920 x 1080 px', value: '1920x1080' },
];

function getOrientation(width, height) {
	if (!width || !height) return '';
	return width > height ? 'landscape' : 'portrait';
}

function App() {
	const [image, setImage] = useState(null);
	const [previewUrl, setPreviewUrl] = useState('');
	const [previewMeta, setPreviewMeta] = useState({});
	const [targetSize, setTargetSize] = useState('');
	const [quality, setQuality] = useState(8);
	const [size, setSize] = useState('');
	const [compressedUrl, setCompressedUrl] = useState('');
		const [loading, setLoading] = useState(false);
		const [error, setError] = useState('');
		const [compressedMeta, setCompressedMeta] = useState({ size: 0, width: 0, height: 0 });
		const fileInput = useRef();

	// Read image and get meta
	const handleFile = (file) => {
		setError('');
		setCompressedUrl('');
		if (!file) return;
		setImage(file);
		const url = URL.createObjectURL(file);
		setPreviewUrl(url);
		const img = new window.Image();
		img.onload = () => {
			setPreviewMeta({ width: img.width, height: img.height });
		};
		img.src = url;
	};

	const onDrop = (e) => {
		e.preventDefault();
		if (e.dataTransfer.files && e.dataTransfer.files[0]) {
			handleFile(e.dataTransfer.files[0]);
		}
	};

	const onInputChange = (e) => {
		if (e.target.files && e.target.files[0]) {
			handleFile(e.target.files[0]);
		}
	};

	const onDragOver = (e) => {
		e.preventDefault();
	};

		const handleCompress = async () => {
			if (!image) return;
			setLoading(true);
			setError('');
			setCompressedUrl('');
			setCompressedMeta({ size: 0, width: 0, height: 0 });
			const formData = new FormData();
			formData.append('image', image);
			if (targetSize) formData.append('targetSize', targetSize);
			if (quality) formData.append('quality', quality);
			if (size) {
				const [w, h] = size.split('x');
				formData.append('width', w);
				formData.append('height', h);
			}
			try {
				// const res = await axios.post('http://localhost:5000/api/compress-image', formData, {
                const res = await axios.post(`${API_BASE}/api/compress-image`, formData, {
					responseType: 'blob',
				});
				const blob = res.data;
				setCompressedUrl(URL.createObjectURL(blob));
				// Get size in bytes
				const size = blob.size;
				// Get resolution
				const img = new window.Image();
				img.onload = () => {
					setCompressedMeta({ size, width: img.width, height: img.height });
				};
				img.src = URL.createObjectURL(blob);
			} catch (err) {
				setError('Compression failed. Try different settings.');
			}
			setLoading(false);
		};

	const orientation = getOrientation(previewMeta.width, previewMeta.height);

		const handleReset = () => {
			setCompressedUrl('');
			setCompressedMeta({ size: 0, width: 0, height: 0 });
			setError('');
		};

		return (
			<div className="app-container">
				<h1>Modern Image Compressor</h1>
			<div
				className={`dropzone${image ? '' : ' dragover'}`}
				onDrop={onDrop}
				onDragOver={onDragOver}
				onClick={() => fileInput.current.click()}
			>
				{image ? (
					<span>{image.name}</span>
				) : (
					<span>Drag & Drop or Click to Upload Image</span>
				)}
				<input
					type="file"
					accept="image/*"
					style={{ display: 'none' }}
					ref={fileInput}
					onChange={onInputChange}
				/>
			</div>

			<div className="controls">
				<div className="control-group">
					<label>Target Size (e.g. 1mb or 500kb)</label>
					<input
						type="text"
						placeholder="e.g. 1mb or 500kb"
						value={targetSize}
						onChange={e => setTargetSize(e.target.value)}
					/>
				</div>
				<div className="control-group">
					<label>Quality (1-10)</label>
					<input
						type="number"
						min={1}
						max={10}
						value={quality}
						onChange={e => setQuality(Number(e.target.value))}
					/>
				</div>
				<div className="control-group">
					<label>Size</label>
					<select value={size} onChange={e => setSize(e.target.value)}>
						{sizeOptions.map(opt => (
							<option key={opt.value} value={opt.value}>{opt.label}</option>
						))}
					</select>
				</div>
			</div>

			<div className="preview-section" style={{ alignItems: 'flex-start' }}>
			<div className="preview-box" style={{ position: 'relative' }}>
					<div style={{ marginBottom: 8, fontWeight: 500 }}>Original Preview</div>
					{previewUrl ? (
						<img
							src={previewUrl}
							alt="preview"
							style={{
								aspectRatio: orientation === 'portrait' ? '3/4' : '4/3',
								objectFit: 'contain',
								width: '100%',
								maxHeight: 220,
							}}
						/>
					) : (
						<div style={{ color: '#bfc9d9' }}>No image selected</div>
					)}
					{previewMeta.width && previewMeta.height && (
						<div style={{ fontSize: 13, color: '#888', marginTop: 6 }}>
							{previewMeta.width} x {previewMeta.height} px ({orientation})
						</div>
					)}
				</div>
						<div className="preview-box">
							<div style={{ marginBottom: 8, fontWeight: 500 }}>Compressed Preview</div>
							{compressedUrl ? (
								<>
									<img
										src={compressedUrl}
										alt="compressed"
										style={{
											aspectRatio: orientation === 'portrait' ? '3/4' : '4/3',
											objectFit: 'contain',
											width: '100%',
											maxHeight: 220,
										}}
									/>
									<div style={{ fontSize: 13, color: '#888', marginTop: 6 }}>
										{compressedMeta.size > 0 && (
											<>
												Size: {compressedMeta.size > 1024 * 1024
													? (compressedMeta.size / (1024 * 1024)).toFixed(2) + ' MB'
													: (compressedMeta.size / 1024).toFixed(2) + ' KB'}
												<br />
												Resolution: {compressedMeta.width} x {compressedMeta.height} px
											</>
										)}
									</div>
								</>
							) : (
								<div style={{ color: '#bfc9d9' }}>No compressed image</div>
							)}
										{compressedUrl && (
											<>
												<a
													href={compressedUrl}
													download={`compressed_${image?.name || 'image'}`}
													style={{ display: 'inline-block', marginTop: 10, marginRight: 8 }}
												>
													<button>Download</button>
												</a>
												<button onClick={handleReset} style={{ background: '#bfc9d9', color: '#2d3a4b', marginTop: 10 }}>
													Reset
												</button>
											</>
										)}
						</div>
			</div>

			{error && <div style={{ color: 'red', marginBottom: 12 }}>{error}</div>}

			<button onClick={handleCompress} disabled={!image || loading}>
				{loading ? 'Compressing...' : 'Reduce / Compress'}
			</button>
		</div>
	);
}

export default App;