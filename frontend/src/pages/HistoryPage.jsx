import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Rate, Typography, Spin, Alert, Empty, Tag } from 'antd';
import { getHistory } from '../utils/api';

const { Title, Text } = Typography;

export default function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getHistory()
      .then((data) => setRecords(data.records || []))
      .catch((err) => setError(err.message || 'Failed to load history.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="screen-breadcrumb">GENERATION HISTORY</div>
      <div className="main-content">
        <Title level={3} style={{ marginBottom: 20 }}>Generation History</Title>

        {loading && <Spin size="large" style={{ display: 'block', margin: '48px auto' }} />}
        {error && <Alert message={error} type="error" />}
        {!loading && !error && records.length === 0 && (
          <Empty description="No saved generations yet." />
        )}

        <Row gutter={[20, 20]}>
          {records.map((rec) => (
            <Col key={rec.id} xs={24} sm={12} md={8} lg={6}>
              <Card
                className="history-card"
                cover={
                  <img
                    alt="garment"
                    src={rec.imageUrl}
                    style={{ height: 200, objectFit: 'cover' }}
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                }
                bodyStyle={{ padding: 12 }}
              >
                <div style={{ marginBottom: 6 }}>
                  <Rate disabled value={rec.rating} style={{ fontSize: 14 }} />
                </div>
                <Text style={{ fontSize: 12, color: '#888', display: 'block' }}>
                  {rec.metadata?.garmentInput}
                </Text>
                <Text style={{ fontSize: 12, color: '#888', display: 'block' }}>
                  Fabric: {rec.metadata?.fabricInput}
                </Text>
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 12,
                      height: 12,
                      background: rec.metadata?.color,
                      borderRadius: 2,
                      border: '1px solid #ccc',
                    }}
                  />
                  <Text style={{ fontSize: 11 }}>{rec.metadata?.color}</Text>
                </div>
                {rec.comment && (
                  <Text italic style={{ fontSize: 11, color: '#aaa', display: 'block', marginTop: 4 }}>
                    "{rec.comment}"
                  </Text>
                )}
                <Text style={{ fontSize: 10, color: '#ccc', display: 'block', marginTop: 6 }}>
                  {new Date(rec.savedAt).toLocaleString()}
                </Text>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </>
  );
}
