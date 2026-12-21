import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TokenForm from '../components/TokenForm';
import { QUEUE_STATUSES, SHOP_STATUSES } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import {
  createTokenId,
  findActiveTokenByStudentId,
  generateNextTokenNumber,
  loadQueue,
  saveActiveToken,
  saveQueue,
} from '../services/queueStorage';

export default function GenerateToken() {
  const navigate = useNavigate();
  const { settings } = useQueue();
  const [duplicateNotice, setDuplicateNotice] = useState(null);

  const isClosed = settings.shopStatus !== SHOP_STATUSES.OPEN;

  const handleTokenSubmit = (formData) => {
    if (isClosed) return;

    const currentQueue = loadQueue();
    const existing = findActiveTokenByStudentId(currentQueue, formData.studentId);

    if (existing) {
      setDuplicateNotice(existing);
      saveActiveToken(existing.id);
      return;
    }

    setDuplicateNotice(null);

    const newToken = {
      id: createTokenId(currentQueue),
      tokenNumber: generateNextTokenNumber(currentQueue),
      studentName: formData.studentName,
      studentId: formData.studentId,
      department: formData.department,
      yearOfStudy: formData.yearOfStudy,
      serviceType: formData.serviceType,
      description: formData.description,
      status: QUEUE_STATUSES.WAITING,
      createdAt: new Date().toISOString(),
    };

    const updatedQueue = [...currentQueue, newToken];
    saveQueue(updatedQueue);
    saveActiveToken(newToken.id);

    navigate('/my-token', {
      state: {
        message: `Token ${newToken.tokenNumber} generated successfully!`,
      },
    });
  };

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>Generate Token</h1>
        <p className="page-subtitle">
          Fill in your student details and select the stationery service you need.
        </p>
      </div>

      {isClosed && (
        <div className="notice notice-error" role="status">
          The shop queue is currently <strong>{settings.shopStatus}</strong>. New
          token requests are temporarily disabled.
        </div>
      )}

      {duplicateNotice && (
        <div className="notice notice-info" role="alert">
          Student ID <strong>{duplicateNotice.studentId}</strong> already has an
          active token (<strong>{duplicateNotice.tokenNumber}</strong> —{' '}
          {duplicateNotice.status}).{' '}
          <Link to="/my-token" className="text-link">
            View My Token &rarr;
          </Link>
        </div>
      )}

      <TokenForm onSubmitToken={handleTokenSubmit} disabled={isClosed} />
    </div>
  );
}
