import { useNavigate } from 'react-router-dom';
import TokenForm from '../components/TokenForm';
import { QUEUE_STATUSES } from '../data/sampleQueue';
import {
  createTokenId,
  generateNextTokenNumber,
  loadQueue,
  saveActiveToken,
  saveQueue,
} from '../services/queueStorage';

export default function GenerateToken() {
  const navigate = useNavigate();

  const handleTokenSubmit = (formData) => {
    const currentQueue = loadQueue();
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

      <TokenForm onSubmitToken={handleTokenSubmit} />
    </div>
  );
}
