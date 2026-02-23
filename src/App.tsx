import React, { useState, useRef, useEffect } from 'react';
import ReactCrop from 'react-image-crop';
import type { Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Camera, ImagePlus, Printer, Trash2, Check, X, Scissors, Wand2, RotateCw, Eraser, Save } from 'lucide-react';
import { addQuestion, getAllQuestions, deleteQuestion } from './db';
import type { Question } from './db';
import './App.css';

const BlobImage: React.FC<{ blob: Blob, className?: string, alt?: string, style?: React.CSSProperties }> = ({ blob, className, alt, style }) => {
  const [url, setUrl] = useState<string>('');
  useEffect(() => {
    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (active) setUrl(reader.result as string);
    };
    reader.readAsDataURL(blob);
    return () => { active = false; };
  }, [blob]);
  return url ? <img src={url} className={className} alt={alt} style={style} /> : <div className={className} style={{ ...style, backgroundColor: '#f5f5f5', minHeight: 100 }} />;
};

function App() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Crop state
  const [imgSrc, setImgSrc] = useState<string>('');
  const [crop, setCrop] = useState<Crop>();
  const [applyScanFilter, setApplyScanFilter] = useState<boolean>(true);
  const [scanIntensity, setScanIntensity] = useState<number>(140);

  // Edit/Eraser state
  const [editingImg, setEditingImg] = useState<string>('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [eraserSize, setEraserSize] = useState(25);
  const editCanvasRef = useRef<HTMLCanvasElement>(null);

  // Print state
  const [showPrintPreview, setShowPrintPreview] = useState<boolean>(false);
  const [printSizes, setPrintSizes] = useState<Record<string, number>>({});

  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load questions
  const loadQuestions = async () => {
    const rawQs = await getAllQuestions();
    setQuestions(rawQs.sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  // Handle capture/upload
  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      // Use createObjectURL instead of heavy base64 to avoid Safari memory dropping & blurring
      setImgSrc(URL.createObjectURL(e.target.files[0]));
    }
  };

  // Convert cropped area to Blob
  const performCrop = async () => {
    if (!imgRef.current || !crop || !crop.width || !crop.height) return;
    const image = imgRef.current;

    // Treat crop as percentage to completely bypass completely retina/display scaling bugs
    let pctCrop = crop;
    if (crop.unit === 'px') {
      pctCrop = {
        unit: '%',
        x: (crop.x / image.width) * 100,
        y: (crop.y / image.height) * 100,
        width: (crop.width / image.width) * 100,
        height: (crop.height / image.height) * 100,
      };
    }

    const cropX = Math.round((pctCrop.x / 100) * image.naturalWidth);
    const cropY = Math.round((pctCrop.y / 100) * image.naturalHeight);
    const cropWidth = Math.round((pctCrop.width / 100) * image.naturalWidth);
    const cropHeight = Math.round((pctCrop.height / 100) * image.naturalHeight);

    const canvas = document.createElement('canvas');
    canvas.width = cropWidth || 1;
    canvas.height = cropHeight || 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      image,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );

    if (applyScanFilter) {
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        const contrast = (100 + (scanIntensity - 100) * 2) / 100;
        const brightness = scanIntensity / 100;
        const intercept = 128 * (1 - contrast);

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          let gray = 0.299 * r + 0.587 * g + 0.114 * b;
          gray = gray * brightness;
          gray = gray * contrast + intercept;
          gray = Math.max(0, Math.min(255, gray));
          data[i] = gray;
          data[i + 1] = gray;
          data[i + 2] = gray;
        }
        ctx.putImageData(imgData, 0, 0);
      } catch (e) {
        console.error("Filter error:", e);
      }
    }

    // Now go to the Edit screen using DataURL to allow erasing
    setEditingImg(canvas.toDataURL('image/jpeg', 1.0));
    setImgSrc('');
    setCrop(undefined);
  };

  const cancelCrop = () => {
    setImgSrc('');
    setCrop(undefined);
    setEditingImg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onImageLoad = () => {
    // Default 80% box in the center using percentage to bypass resizing bugs
    setCrop({ unit: '%', x: 10, y: 10, width: 80, height: 80 });
  };

  const handleRotate = () => {
    if (!imgRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = imgRef.current.naturalHeight;
    canvas.height = imgRef.current.naturalWidth;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(imgRef.current, -imgRef.current.naturalWidth / 2, -imgRef.current.naturalHeight / 2);

    // We can use DataURL since it's just for display/crop precursor
    setImgSrc(canvas.toDataURL('image/jpeg', 1.0));
    // Reset crop
    setCrop({ unit: '%', x: 10, y: 10, width: 80, height: 80 });
  };

  // ---------------- Eraser Logic ----------------
  useEffect(() => {
    if (editingImg && editCanvasRef.current) {
      const canvas = editCanvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx?.drawImage(img, 0, 0);
      };
      img.src = editingImg;
    }
  }, [editingImg]);

  const getCanvasPos = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let clientX, clientY;
    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!editCanvasRef.current) return;
    setIsDrawing(true);
    const ctx = editCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e, editCanvasRef.current);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = eraserSize;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !editCanvasRef.current) return;
    const ctx = editCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e, editCanvasRef.current);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    setIsDrawing(false);
  };

  const saveEditedImage = () => {
    if (!editCanvasRef.current) return;
    editCanvasRef.current.toBlob(async (blob) => {
      if (blob) {
        await addQuestion(blob);
        await loadQuestions();
        setEditingImg('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }, 'image/jpeg', 0.95);
  };
  // ----------------------------------------------


  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this collection?')) {
      await deleteQuestion(id);
      loadQuestions();
    }
  };

  const handlePrint = () => {
    // initialize size mappings
    const defaultSizes: Record<string, number> = {};
    selectedIds.forEach(id => defaultSizes[id] = 100);
    setPrintSizes(defaultSizes);
    setShowPrintPreview(true);
  };

  const onBoxClick = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  // View: Crop Mode
  if (imgSrc) {
    return (
      <div className="crop-view">
        <header className="crop-header">
          <button className="btn-icon" onClick={cancelCrop}>
            <X size={24} />
          </button>
          <div style={{ fontWeight: 600 }}>Select Region</div>
          <button className="btn-icon" onClick={performCrop} style={{ color: 'hsl(var(--primary-light))' }}>
            <Check size={24} />
          </button>
        </header>
        <div className="crop-body">
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
          >
            <img
              ref={imgRef}
              src={imgSrc}
              alt="Crop me"
              onLoad={onImageLoad}
              style={{
                maxHeight: '70vh',
                maxWidth: '100%',
                objectFit: 'contain',
                filter: applyScanFilter ? `grayscale(100%) contrast(${100 + (scanIntensity - 100) * 2}%) brightness(${scanIntensity}%)` : 'none'
              }}
            />
          </ReactCrop>
        </div>
        {applyScanFilter && (
          <div style={{ padding: '0 20px 10px 20px', display: 'flex', gap: '15px', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', whiteSpace: 'nowrap' }}>去黑底调节:</span>
            <input
              type="range" min="100" max="250"
              value={scanIntensity}
              onChange={e => setScanIntensity(Number(e.target.value))}
              style={{ flex: 1 }}
            />
          </div>
        )}
        <footer className="crop-footer" style={{ gap: '16px' }}>
          <button
            className="btn-icon"
            style={{
              backgroundColor: applyScanFilter ? 'hsl(var(--primary))' : 'hsla(var(--text-muted), 0.2)',
              color: applyScanFilter ? '#fff' : 'hsl(var(--text-main))'
            }}
            onClick={() => setApplyScanFilter(!applyScanFilter)}
            title="Toggle Scan Filter"
          >
            <Wand2 size={20} />
          </button>
          <button className="btn-icon" onClick={handleRotate} title="Rotate Image 90°">
            <RotateCw size={20} />
          </button>
          <button className="btn-primary" onClick={performCrop}>
            <Scissors size={20} />
            Crop & Save
          </button>
        </footer>
      </div>
    );
  }

  // View: Edit (Eraser) Mode
  if (editingImg) {
    return (
      <div className="crop-view">
        <header className="crop-header">
          <button className="btn-icon" onClick={() => setEditingImg('')}>
            <X size={24} />
          </button>
          <div style={{ fontWeight: 600 }}>指尖涂抹去笔迹</div>
          <button className="btn-icon" onClick={saveEditedImage} style={{ color: 'hsl(var(--primary-light))' }}>
            <Check size={24} />
          </button>
        </header>
        <div className="crop-body" style={{ position: 'relative' }}>
          <canvas
            ref={editCanvasRef}
            style={{ maxWidth: '100%', maxHeight: '65vh', touchAction: 'none', objectFit: 'contain' }}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={stopDraw}
          />
        </div>
        <div style={{ padding: '0 20px 20px 20px', display: 'flex', gap: '15px', alignItems: 'center' }}>
          <Eraser size={20} color="#fff" />
          <input
            type="range" min="10" max="120"
            value={eraserSize}
            onChange={e => setEraserSize(Number(e.target.value))}
            style={{ flex: 1 }}
          />
        </div>
        <footer className="crop-footer">
          <button className="btn-primary" onClick={saveEditedImage} style={{ width: '100%' }}>
            <Save size={20} /> 完成编辑并保存
          </button>
        </footer>
      </div>
    );
  }

  // View: Main List
  const hasSelected = selectedIds.size > 0;

  // Filter selected questions for printing
  const selectedQuestions = questions.filter(q => selectedIds.has(q.id));

  if (showPrintPreview) {
    return (
      <>
        <div className="app-container no-print" style={{ backgroundColor: '#f9f9f9' }}>
          <header>
            <button className="btn-icon" onClick={() => setShowPrintPreview(false)}>
              <X size={24} />
            </button>
            <div style={{ fontWeight: 600 }}>排版与打印预览</div>
            <button className="btn-primary" onClick={() => window.print()} style={{ padding: '8px 16px', fontSize: '14px' }}>
              <Printer size={16} /> 去打印!
            </button>
          </header>

          <div style={{ padding: '20px', background: '#fff', borderBottom: '1px solid #ddd' }}>
            <p style={{ fontSize: '13px', color: '#666', lineHeight: 1.5 }}>
              您现在可以<strong>单独调整每道题</strong>的大小！<br />向左滑动滑块来缩小某道题的尺寸，排版引擎会在打印时将它们自适应排列在A4纸上。
            </p>
          </div>

          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', flex: 1 }}>
            {selectedQuestions.map((q, idx) => {
              const pWidth = printSizes[q.id] || 100;
              return (
                <div key={'pview-' + q.id} style={{ background: '#fff', padding: '10px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#333' }}>题目 {idx + 1}</div>
                    <div style={{ fontSize: '12px', color: '#888' }}>宽 {pWidth}%</div>
                  </div>
                  <input
                    type="range"
                    min="20" max="100"
                    value={pWidth}
                    onChange={e => setPrintSizes(prev => ({ ...prev, [q.id]: Number(e.target.value) }))}
                    style={{ width: '100%', marginBottom: '15px' }}
                  />
                  <div style={{ border: '1px dashed #e0e0e0', padding: 5 }}>
                    <BlobImage blob={q.blob} style={{ width: `${pWidth}%`, display: 'block', margin: '0 auto' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actual hidden printable list */}
        <div className="print-list" aria-hidden="true">
          {selectedQuestions.map(q => (
            <div key={'print-' + q.id} className="print-item">
              <BlobImage blob={q.blob} className="print-item-img" style={{ width: `${printSizes[q.id] || 100}%`, margin: '0 auto' }} alt="Print question" />
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="app-container no-print">
        <header>
          <h1>GradeUp.</h1>
          <button className="btn-icon" onClick={() => fileInputRef.current?.click()} aria-label="Add photo">
            <Camera size={22} />
          </button>
        </header>

        {questions.length === 0 ? (
          <div className="empty-state">
            <ImagePlus className="empty-state-icon" />
            <h2>No Questions Yet</h2>
            <p>Tap the + or Camera button to take a photo of your incorrect problems and save them here.</p>
          </div>
        ) : (
          <div className="q-list">
            {questions.map((q, idx) => {
              const selected = selectedIds.has(q.id);
              return (
                <div
                  key={q.id}
                  className={`q-item ${selected ? 'selected' : ''}`}
                  onClick={() => onBoxClick(q.id)}
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <div className="q-img-wrap">
                    <BlobImage blob={q.blob} alt="Problem" />
                  </div>
                  <div className="q-actions">
                    <div className="q-checkbox">
                      {selected && <Check size={14} strokeWidth={3} />}
                    </div>
                    <button className="btn-icon btn-del" onClick={(e) => handleDelete(q.id, e)}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Floating Add buttons */}
        <div className="floating-actions">
          {hasSelected && (
            <button className="btn-primary" style={{ marginBottom: 10 }} onClick={handlePrint}>
              <Printer size={20} />
              Print Selected ({selectedIds.size})
            </button>
          )}
          <button className="btn-primary" onClick={() => fileInputRef.current?.click()}>
            <Camera size={20} />
            Capture New Problem
          </button>
        </div>
      </div>

      {/* Hidden file input for capturing from camera or uploading */}
      <input
        type="file"
        accept="image/*"
        // Important: 'environment' opens the rear camera on mobile
        capture="environment"
        ref={fileInputRef}
        onChange={onSelectFile}
        className="hidden-input no-print"
      />

      {/* Print View: Just the selected images sequentially */}
      <div className="print-list" aria-hidden="true">
        {selectedQuestions.map(q => (
          <div key={'print-' + q.id} className="print-item">
            <BlobImage blob={q.blob} className="print-item-img" style={{ width: `${printSizes[q.id] || 100}%`, margin: '0 auto' }} alt="Print question" />
          </div>
        ))}
      </div>
    </>
  );
}

export default App;
