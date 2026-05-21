import React, { useState, useRef } from 'react';
import {
  Row, Col, Radio, Button, Input, Alert, Spin, Typography, message,
} from 'antd';
import { PlusOutlined, LoadingOutlined } from '@ant-design/icons';
import { generateGarment } from '../utils/api';
import ResultScreen from '../components/ResultScreen';

const { Title, Text } = Typography;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

function validateImageFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Invalid file type. Allowed: PNG, JPG, JPEG, WEBP.';
  if (file.size > MAX_FILE_SIZE) return 'File size exceeds 10MB limit.';
  return null;
}

function UploadBox({ file, onFileChange, label }) {
  const inputRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) onFileChange(dropped);
  };

  const handleClick = () => inputRef.current.click();

  return (
    <div
      className={`upload-area${file ? ' has-file' : ''}`}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp"
        style={{ display: 'none' }}
        onChange={(e) => onFileChange(e.target.files[0])}
      />
      {file ? (
        <>
          <img
            src={URL.createObjectURL(file)}
            alt="preview"
            style={{ maxHeight: 70, maxWidth: '100%', borderRadius: 4 }}
          />
          <div style={{ fontSize: 12, color: '#52c41a', marginTop: 4 }}>✓ {file.name}</div>
        </>
      ) : (
        <>
          <PlusOutlined style={{ fontSize: 22, color: '#ccc' }} />
          <div className="upload-hint">
            Click to upload or drag &amp; drop<br />
            PNG / JPG / WEBP — max 10MB
          </div>
        </>
      )}
    </div>
  );
}

export default function GeneratePage() {
  // Garment
  const [garmentMode, setGarmentMode] = useState('image');
  const [garmentFile, setGarmentFile] = useState(null);
  const [garmentText, setGarmentText] = useState('');
  const [garmentError, setGarmentError] = useState('');

  // Color
  const [colorMode, setColorMode] = useState('picker');
  const [colorHex, setColorHex] = useState('#E00B48');
  const [colorFile, setColorFile] = useState(null);
  const [colorError, setColorError] = useState('');

  // Fabric
  const [fabricMode, setFabricMode] = useState('image');
  const [fabricFile, setFabricFile] = useState(null);
  const [fabricText, setFabricText] = useState('');
  const [fabricError, setFabricError] = useState('');

  // Generation state
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState('');
  const [screenIndex, setScreenIndex] = useState(1);

  const handleGarmentFile = (file) => {
    const err = validateImageFile(file);
    if (err) { setGarmentError(err); return; }
    setGarmentError('');
    setGarmentFile(file);
  };

  const handleColorFile = (file) => {
    const err = validateImageFile(file);
    if (err) { setColorError(err); return; }
    setColorError('');
    setColorFile(file);
  };

  const handleFabricFile = (file) => {
    const err = validateImageFile(file);
    if (err) { setFabricError(err); return; }
    setFabricError('');
    setFabricFile(file);
  };

  const validate = () => {
    let valid = true;

    if (garmentMode === 'image' && !garmentFile) {
      setGarmentError('Required — at least one of image/text');
      valid = false;
    } else if (garmentMode === 'text' && !garmentText.trim()) {
      setGarmentError('Required — at least one of image/text');
      valid = false;
    } else {
      setGarmentError('');
    }

    if (colorMode === 'picker' || colorMode === 'hex') {
      if (!colorHex || !/^#[0-9A-Fa-f]{6}$/.test(colorHex)) {
        setColorError('Required — at least one color input');
        valid = false;
      } else {
        setColorError('');
      }
    } else if (colorMode === 'image') {
      if (!colorFile) {
        setColorError('Required — at least one color input');
        valid = false;
      } else {
        setColorError('');
      }
    }

    if (fabricMode === 'image' && !fabricFile) {
      setFabricError('Required — at least one of image/text');
      valid = false;
    } else if (fabricMode === 'text' && !fabricText.trim()) {
      setFabricError('Required — at least one of image/text');
      valid = false;
    } else {
      setFabricError('');
    }

    return valid;
  };

  const handleGenerate = async () => {
    if (!validate()) return;

    setLoading(true);
    setApiError('');
    setScreenIndex(2);

    const formData = new FormData();
    if (garmentMode === 'image' && garmentFile) formData.append('garmentImage', garmentFile);
    if (garmentMode === 'text') formData.append('garmentText', garmentText.trim());
    if ((colorMode === 'picker' || colorMode === 'hex') && colorHex) formData.append('colorHex', colorHex);
    if (colorMode === 'image' && colorFile) formData.append('colorImage', colorFile);
    if (fabricMode === 'image' && fabricFile) formData.append('fabricImage', fabricFile);
    if (fabricMode === 'text') formData.append('fabricText', fabricText.trim());

    try {
      const data = await generateGarment(formData);
      if (data.success) {
        setResult(data);
        setScreenIndex(3);
      } else {
        setApiError(data.error || 'Generation failed.');
        setScreenIndex(1);
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Generation failed.';
      setApiError(msg);
      setScreenIndex(1);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAgain = () => {
    setGarmentFile(null);
    setGarmentText('');
    setGarmentError('');
    setColorHex('#E00B48');
    setColorFile(null);
    setColorError('');
    setFabricFile(null);
    setFabricText('');
    setFabricError('');
    setResult(null);
    setApiError('');
    setLoading(false);
    setScreenIndex(1);
  };

  const screenLabel =
    screenIndex === 1
      ? 'GENERATE GARMENT — Initial State'
      : screenIndex === 2
      ? 'GENERATE GARMENT — Inputs Filled, Processing'
      : 'GENERATION RESULT + SATISFACTION RATING';

  return (
    <>
      <div className="screen-breadcrumb">
        SCREEN {screenIndex} OF 3 — {screenLabel}
      </div>

      <div className="main-content">
        {/* Processing screen (screen 2) */}
        {loading && (
          <div className="section-card" style={{ textAlign: 'center', padding: 48 }}>
            <Title level={3}>Generate Garment</Title>

            {/* Summary of filled inputs */}
            <Row gutter={24} style={{ marginBottom: 32, marginTop: 16 }}>
              <Col span={8}>
                <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 6, padding: 12 }}>
                  <Text style={{ fontSize: 12, color: '#888' }}>1. Garment Design</Text>
                  <div style={{ fontSize: 12, background: '#e6f4ff', borderRadius: 4, display: 'inline-block', padding: '2px 8px', marginTop: 6 }}>
                    {garmentMode}
                  </div>
                  {garmentFile && (
                    <div style={{ marginTop: 8 }}>
                      <img src={URL.createObjectURL(garmentFile)} alt="" style={{ width: 60, height: 60, objectFit: 'cover', border: '1px solid #d9f7be' }} />
                      <div style={{ fontSize: 11, color: '#52c41a' }}>✓ File uploaded</div>
                    </div>
                  )}
                  {garmentMode === 'text' && <div style={{ marginTop: 8, fontWeight: 600 }}>{garmentText}</div>}
                </div>
              </Col>
              <Col span={8}>
                <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 6, padding: 12 }}>
                  <Text style={{ fontSize: 12, color: '#888' }}>2. Color</Text>
                  <div style={{ fontSize: 12, background: '#e6f4ff', borderRadius: 4, display: 'inline-block', padding: '2px 8px', marginTop: 6 }}>
                    {colorMode}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 28, height: 28, background: colorHex, borderRadius: 4, border: '1px solid #eee' }} />
                    <span style={{ fontWeight: 600 }}>{colorHex}</span>
                  </div>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 6, padding: 12 }}>
                  <Text style={{ fontSize: 12, color: '#888' }}>3. Fabric / Material</Text>
                  <div style={{ fontSize: 12, background: '#e6f4ff', borderRadius: 4, display: 'inline-block', padding: '2px 8px', marginTop: 6 }}>
                    {fabricMode}
                  </div>
                  {fabricMode === 'text' && <div style={{ marginTop: 8, fontWeight: 600 }}>{fabricText}</div>}
                  {fabricFile && <div style={{ fontSize: 11, color: '#52c41a', marginTop: 8 }}>✓ File uploaded</div>}
                </div>
              </Col>
            </Row>

            <div style={{ padding: '32px 0' }}>
              <Title level={4} style={{ color: '#1a2744' }}>Generating your image...</Title>
              <Spin indicator={<LoadingOutlined style={{ fontSize: 64, color: '#1677ff' }} spin />} style={{ margin: '20px 0' }} />
              <div style={{ fontSize: 13, color: '#888', marginTop: 16 }}>
                This usually takes 10 – 60 seconds. Please wait and do not refresh the page.
              </div>
              <Button disabled style={{ marginTop: 20, width: 200 }}>Generating...</Button>
              <Alert message="Button disabled while processing" type="warning" style={{ marginTop: 8, maxWidth: 280, margin: '8px auto 0' }} />
            </div>
          </div>
        )}

        {/* Result screen (screen 3) */}
        {!loading && result && (
          <ResultScreen result={result} onGenerateAgain={handleGenerateAgain} />
        )}

        {/* Input form screen (screen 1) */}
        {!loading && !result && (
          <div className="section-card">
            <Title level={3} style={{ marginBottom: 4 }}>Generate Garment</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              Provide the garment design, color, and fabric to generate a photorealistic product image.
            </Text>

            {apiError && (
              <Alert message={apiError} type="error" showIcon style={{ marginTop: 16, marginBottom: 8 }} closable onClose={() => setApiError('')} />
            )}

            <Row gutter={24} style={{ marginTop: 20 }}>
              {/* === GARMENT DESIGN === */}
              <Col xs={24} md={8}>
                <div className="section-card" style={{ border: '1px solid #f0f0f0' }}>
                  <div className="section-title">1. Garment Design</div>
                  <div className="section-subtitle">How would you like to specify the garment?</div>

                  <Radio.Group
                    value={garmentMode}
                    onChange={(e) => { setGarmentMode(e.target.value); setGarmentError(''); }}
                    style={{ marginBottom: 12 }}
                  >
                    <Radio value="image">Upload Image</Radio>
                    <Radio value="text">Text Description</Radio>
                  </Radio.Group>

                  {garmentMode === 'image' && (
                    <>
                      <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>Garment Sketch / Reference Image</div>
                      <UploadBox file={garmentFile} onFileChange={handleGarmentFile} />
                    </>
                  )}

                  <div style={{ fontSize: 12, color: '#555', marginTop: 10, marginBottom: 4 }}>Or type a description</div>
                  <Input
                    placeholder="E.g. Sherwani, Kurta, A-line dress"
                    value={garmentText}
                    disabled={garmentMode === 'image' && !!garmentFile}
                    onChange={(e) => {
                      setGarmentText(e.target.value);
                      if (garmentMode === 'text') setGarmentMode('text');
                      setGarmentError('');
                    }}
                    onFocus={() => setGarmentMode('text')}
                  />

                  {garmentError && (
                    <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 6, border: '1px solid #ffccc7', borderRadius: 4, padding: '3px 8px', background: '#fff2f0' }}>
                      {garmentError}
                    </div>
                  )}
                </div>
              </Col>

              {/* === COLOR === */}
              <Col xs={24} md={8}>
                <div className="section-card" style={{ border: '1px solid #f0f0f0' }}>
                  <div className="section-title">2. Color</div>
                  <div className="section-subtitle">How would you like to specify the color?</div>

                  <Radio.Group
                    value={colorMode}
                    onChange={(e) => { setColorMode(e.target.value); setColorError(''); }}
                    style={{ marginBottom: 12 }}
                  >
                    <Radio value="picker">Color Picker</Radio>
                    <Radio value="hex">Hex Code</Radio>
                    <Radio value="image">Color Image</Radio>
                  </Radio.Group>

                  {(colorMode === 'picker' || colorMode === 'hex') && (
                    <>
                      <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>Select Color</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, background: '#fff0f0', border: '1px solid #ffc0c0', borderRadius: 6, padding: '8px 12px' }}>
                        <input
                          type="color"
                          value={colorHex}
                          onChange={(e) => { setColorHex(e.target.value.toUpperCase()); setColorError(''); }}
                          style={{ width: 42, height: 42, border: 'none', cursor: 'pointer', padding: 0, background: 'none' }}
                        />
                        <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: 1 }}>{colorHex.toUpperCase()}</span>
                      </div>

                      <div style={{ fontSize: 12, color: '#555', marginBottom: 4 }}>Or enter hex code manually</div>
                      <Input
                        value={colorHex}
                        onChange={(e) => {
                          let v = e.target.value.trim();
                          if (!v.startsWith('#')) v = '#' + v;
                          setColorHex(v.toUpperCase());
                          setColorError('');
                        }}
                        placeholder="#E00B48"
                        maxLength={7}
                      />
                    </>
                  )}

                  {colorMode === 'image' && (
                    <>
                      <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>Upload a color reference image</div>
                      <UploadBox file={colorFile} onFileChange={handleColorFile} />
                    </>
                  )}

                  {colorError && (
                    <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 6, border: '1px solid #ffccc7', borderRadius: 4, padding: '3px 8px', background: '#fff2f0' }}>
                      {colorError}
                    </div>
                  )}
                </div>
              </Col>

              {/* === FABRIC === */}
              <Col xs={24} md={8}>
                <div className="section-card" style={{ border: '1px solid #f0f0f0' }}>
                  <div className="section-title">3. Fabric / Material</div>
                  <div className="section-subtitle">How would you like to specify the fabric?</div>

                  <Radio.Group
                    value={fabricMode}
                    onChange={(e) => { setFabricMode(e.target.value); setFabricError(''); }}
                    style={{ marginBottom: 12 }}
                  >
                    <Radio value="image">Upload Image</Radio>
                    <Radio value="text">Text Description</Radio>
                  </Radio.Group>

                  {fabricMode === 'image' && (
                    <>
                      <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>Fabric Swatch / Reference Image</div>
                      <UploadBox file={fabricFile} onFileChange={handleFabricFile} />
                    </>
                  )}

                  <div style={{ fontSize: 12, color: '#555', marginTop: 10, marginBottom: 4 }}>Or type a description</div>
                  <Input
                    placeholder="E.g. Silk, Cotton, Brocade, Linen"
                    value={fabricText}
                    disabled={fabricMode === 'image' && !!fabricFile}
                    onChange={(e) => {
                      setFabricText(e.target.value);
                      if (fabricMode === 'text') setFabricMode('text');
                      setFabricError('');
                    }}
                    onFocus={() => setFabricMode('text')}
                  />

                  {fabricError && (
                    <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 6, border: '1px solid #ffccc7', borderRadius: 4, padding: '3px 8px', background: '#fff2f0' }}>
                      {fabricError}
                    </div>
                  )}
                </div>
              </Col>
            </Row>

            {/* Advanced settings placeholder */}
            <div style={{ marginTop: 16, marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: '#1677ff', cursor: 'default' }}>Advanced Settings</Text>
            </div>

            <div className="generate-btn-row">
              <Button
                type="primary"
                size="large"
                onClick={handleGenerate}
                style={{ width: 220, height: 44, fontSize: 15, background: '#1677ff' }}
              >
                Generate Image
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
