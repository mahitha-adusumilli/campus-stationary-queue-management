import { useState } from 'react';
import { SERVICE_CATEGORIES, YEAR_OPTIONS } from '../data/sampleQueue';

const MAX_DESCRIPTION_LENGTH = 250;

function validateForm(values) {
  const errors = {};
  const trimmedName = values.studentName.trim();
  const trimmedId = values.studentId.trim();
  const trimmedDept = values.department.trim();
  const trimmedDesc = values.description.trim();

  if (!trimmedName) {
    errors.studentName = 'Student name is required.';
  } else if (trimmedName.length < 2) {
    errors.studentName = 'Student name must be at least 2 characters.';
  }

  if (!trimmedId) {
    errors.studentId = 'Student ID is required.';
  } else if (!/^[A-Za-z0-9-]{3,20}$/.test(trimmedId)) {
    errors.studentId = 'Enter a valid alphanumeric Student ID (3-20 characters).';
  }

  if (!trimmedDept) {
    errors.department = 'Department is required.';
  } else if (trimmedDept.length < 2) {
    errors.department = 'Department must be at least 2 characters.';
  }

  if (!YEAR_OPTIONS.includes(values.yearOfStudy)) {
    errors.yearOfStudy = 'Please select a valid year of study.';
  }

  if (!SERVICE_CATEGORIES.includes(values.serviceType)) {
    errors.serviceType = 'Please select a valid service category.';
  }

  if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  return errors;
}

export default function TokenForm({ onSubmitToken, disabled = false }) {
  const [formData, setFormData] = useState({
    studentName: '',
    studentId: '',
    department: '',
    yearOfStudy: YEAR_OPTIONS[0],
    serviceType: SERVICE_CATEGORIES[0],
    description: '',
  });
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (disabled) return;

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const sanitizedData = {
      studentName: formData.studentName.trim(),
      studentId: formData.studentId.trim().toUpperCase(),
      department: formData.department.trim(),
      yearOfStudy: formData.yearOfStudy,
      serviceType: formData.serviceType,
      description: formData.description.trim(),
    };

    if (onSubmitToken) {
      onSubmitToken(sanitizedData);
    }
  };

  return (
    <form className="token-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="studentName">
          Student Name <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="studentName"
          name="studentName"
          type="text"
          value={formData.studentName}
          onChange={handleChange}
          placeholder="Enter full name"
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.studentName)}
          aria-describedby={errors.studentName ? 'studentName-error' : undefined}
        />
        {errors.studentName && (
          <p id="studentName-error" className="field-error" role="alert">
            {errors.studentName}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="studentId">
          Student ID <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="studentId"
          name="studentId"
          type="text"
          value={formData.studentId}
          onChange={handleChange}
          placeholder="e.g. CS2023014"
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.studentId)}
          aria-describedby={errors.studentId ? 'studentId-error' : undefined}
        />
        {errors.studentId && (
          <p id="studentId-error" className="field-error" role="alert">
            {errors.studentId}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="department">
          Department <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="department"
          name="department"
          type="text"
          value={formData.department}
          onChange={handleChange}
          placeholder="e.g. Computer Science"
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.department)}
          aria-describedby={errors.department ? 'department-error' : undefined}
        />
        {errors.department && (
          <p id="department-error" className="field-error" role="alert">
            {errors.department}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="yearOfStudy">
          Year of Study <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <select
          id="yearOfStudy"
          name="yearOfStudy"
          value={formData.yearOfStudy}
          onChange={handleChange}
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.yearOfStudy)}
          aria-describedby={errors.yearOfStudy ? 'yearOfStudy-error' : undefined}
        >
          {YEAR_OPTIONS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        {errors.yearOfStudy && (
          <p id="yearOfStudy-error" className="field-error" role="alert">
            {errors.yearOfStudy}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="serviceType">
          Service Required <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <select
          id="serviceType"
          name="serviceType"
          value={formData.serviceType}
          onChange={handleChange}
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.serviceType)}
          aria-describedby={errors.serviceType ? 'serviceType-error' : undefined}
        >
          {SERVICE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {errors.serviceType && (
          <p id="serviceType-error" className="field-error" role="alert">
            {errors.serviceType}
          </p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="description">
          Optional Description{' '}
          <span className="field-hint">
            ({formData.description.length}/{MAX_DESCRIPTION_LENGTH})
          </span>
        </label>
        <textarea
          id="description"
          name="description"
          rows="3"
          value={formData.description}
          onChange={handleChange}
          placeholder="Any notes (e.g. number of pages, binding type)"
          disabled={disabled}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'description-error' : undefined}
        />
        {errors.description && (
          <p id="description-error" className="field-error" role="alert">
            {errors.description}
          </p>
        )}
      </div>

      <button type="submit" className="btn-primary" disabled={disabled}>
        Request Token
      </button>
    </form>
  );
}
