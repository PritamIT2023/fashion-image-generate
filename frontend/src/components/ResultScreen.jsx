import React, { useState } from 'react';
import { Row, Col, Button, Rate, Input, Alert, Typography, Divider } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { saveRecord } from '../utils/api';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function ResultScreen({ result, onGenerateAgain }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const { imageUrl, metadata } = result;

  const handleSave = async () => {
    if (!rating) { setSaveError('Star rating is required before saving'); return; }
    setSaving(true);
    setSaveError('');
    try {
      await saveRecord({ imageUrl, metadata, rating, comment });
      setSaved(true);
    } catch (err) {
      setSaveError(err.response?.data?.error || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  // Build download URL from imageUrl: /outputs/YYYY/MM/DD/filename
  const buildDownloadUrl = () => {
    // imageUrl = /outputs/YYYY/MM/DD/filename.png
    const parts = imageUrl.replace('/outputs/', '').split('/');
    if (parts.length === 4) {
      return `/api/download/${parts[0]}/${parts[1]}/${parts[2]}/${parts[3]}`;
    }
    return imageUrl;
  };

  return (
    <div className="section-card">
      <Alert
        message={<><strong>✓ Image generated successfully</strong></>}
        type="success"
        style={{ marginBottom: 20 }}
      />
      <Title level={3} style={{ marginBottom: 20 }}>Generation Result</Title>

      <Row gutter={32}>
        {/* Left — generated image */}
        <Col xs={24} md={12}>
          <Text style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Generated Image</Text>
          <div className="result-image-wrapper">
            {imageUrl ? (
              <img src={imageUrl} alt="Generated garment" />
            ) : (
              <span className="result-placeholder">[ Generated Garment Image ]</span>
            )}
          </div>
          {metadata?.filename && (
            <div style={{ fontSize: 11, color: '#aaa', marginTop: 6, textAlign: 'center' }}>{metadata.filename}</div>
          )}
          <Button
            icon={<DownloadOutlined />}
            block
            style={{ marginTop: 12 }}
            href={buildDownloadUrl()}
            download={metadata?.filename || 'garment.png'}
          >
            Download Image
          </Button>
        </Col>

        {/* Right — details + rating */}
        <Col xs={24} md={12}>
          <Text style={{ fontSize: 13, color: '#888', display: 'block', marginBottom: 8 }}>Generation Details</Text>
          <div style={{ border: '1px solid #f0f0f0', borderRadius: 6, padding: 16, marginBottom: 20 }}>
            <table className="meta-table">
              <tbody>
                <tr>
                  <td>Garment Input</td>
                  <td>{metadata?.garmentInput}</td>
                </tr>
                <tr>
                  <td>Color</td>
                  <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 14,
                        height: 14,
                        background: metadata?.color,
                        borderRadius: 2,
                        border: '1px solid #ccc',
                      }}
                    />
                    {metadata?.color}
                  </td>
                </tr>
                <tr>
                  <td>Fabric Input</td>
                  <td>{metadata?.fabricInput}</td>
                </tr>
                <tr>
                  <td>Image Size</td>
                  <td>{metadata?.imageSize}</td>
                </tr>
                <tr>
                  <td>Quality</td>
                  <td>{metadata?.quality}</td>
                </tr>
                {metadata?.prompt && (
                  <tr>
                    <td style={{ verticalAlign: 'top' }}>Prompt</td>
                    <td style={{ fontSize: 11, color: '#888', fontStyle: 'italic' }}>{metadata.prompt}</td>
                  </tr>
                )}
                <tr>
                  <td>Generated At</td>
                  <td>
                    {metadata?.generatedAt
                      ? new Date(metadata.generatedAt).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <Divider />

          <Text strong style={{ fontSize: 14 }}>How satisfied are you with this result?</Text>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>
            Please rate before saving. Your score helps us improve generation quality.
          </div>
          <Rate
            value={rating}
            onChange={setRating}
            disabled={saved}
            style={{ fontSize: 28 }}
          />
          {rating > 0 && (
            <Text style={{ marginLeft: 10, color: '#fa8c16' }}>{rating} out of 5</Text>
          )}

          {saveError && (
            <Alert message={saveError} type="error" style={{ marginTop: 8 }} />
          )}

          <div style={{ marginTop: 12, marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#555' }}>Comments (optional)</Text>
            <TextArea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={saved}
              placeholder="E.g. Good colour match but sleeve detail could be sharper."
              style={{ marginTop: 4 }}
            />
          </div>

          <Row gutter={12}>
            <Col span={12}>
              <Button
                type="primary"
                block
                disabled={!rating || saved}
                loading={saving}
                onClick={handleSave}
              >
                {saved ? 'Saved ✓' : 'Save to Gallery'}
              </Button>
              {!saved && (
                <div style={{ fontSize: 11, color: '#1677ff', marginTop: 4, textAlign: 'center' }}>
                  Saves image file + record to database
                </div>
              )}
            </Col>
            <Col span={12}>
              <Button block icon={<ReloadOutlined />} onClick={onGenerateAgain}>
                Generate Again
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>
    </div>
  );
}
