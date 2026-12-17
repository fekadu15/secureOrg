
import React, { useState, useEffect } from 'react';
import { risksApi } from '../services/api.js';
import { Modal } from '../components/Modal.js';
import { Risk } from '../types/index.js';

interface RiskFormErrors {
  title?: string;
  category?: string;
  description?: string;
  likelihood?: string;
  impact?: string;
  owner?: string;
  treatmentStrategy?: string;
  general?: string;
}

interface RiskFormData {
  title: string;
  category: string;
  description: string;
  likelihood: number;
  impact: number;
  owner: string;
  treatmentStrategy: string;
}

const initialFormData: RiskFormData = {
  title: '',
  category: 'Access Control',
  description: '',
  likelihood: 3,
  impact: 3,
  owner: '',
  treatmentStrategy: ''
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
};

export const RiskRegisterPage: React.FC = () => {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [formData, setFormData] = useState<RiskFormData>({
    ...initialFormData
  });
  const [errors, setErrors] = useState<RiskFormErrors>({});
  const [isCreating, setIsCreating] = useState(false);

  const fetchRisks = async (): Promise<void> => {
    setIsLoading(true);

    try {
      const res = await risksApi.list();
      setRisks(res.risks);
    } catch (error: unknown) {
      console.error('Failed to fetch risks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchRisks();
  }, []);

  const updateField = <K extends keyof RiskFormData>(
    field: K,
    value: RiskFormData[K]
  ): void => {
    setFormData((previous) => ({
      ...previous,
      [field]: value
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      general: undefined
    }));
  };

  const validateForm = (): RiskFormErrors => {
    const validationErrors: RiskFormErrors = {};

    const trimmedTitle = formData.title.trim();
    const trimmedCategory = formData.category.trim();
    const trimmedDescription = formData.description.trim();
    const trimmedOwner = formData.owner.trim();
    const trimmedTreatment = formData.treatmentStrategy.trim();

    // Risk title
    if (!trimmedTitle) {
      validationErrors.title = 'Risk title is required.';
    } else if (trimmedTitle.length < 3) {
      validationErrors.title = 'Risk title must contain at least 3 characters.';
    } else if (trimmedTitle.length > 150) {
      validationErrors.title = 'Risk title cannot exceed 150 characters.';
    }

    // Category
    if (!trimmedCategory) {
      validationErrors.category = 'Category is required.';
    } else if (trimmedCategory.length < 3) {
      validationErrors.category = 'Category must contain at least 3 characters.';
    } else if (trimmedCategory.length > 50) {
      validationErrors.category = 'Category cannot exceed 50 characters.';
    }

    // Description
    if (!trimmedDescription) {
      validationErrors.description = 'Risk description is required.';
    } else if (trimmedDescription.length < 10) {
      validationErrors.description = 'Description must contain at least 10 characters.';
    } else if (trimmedDescription.length > 2000) {
      validationErrors.description = 'Description cannot exceed 2000 characters.';
    }

    // Likelihood
    if (
      !Number.isInteger(formData.likelihood) ||
      formData.likelihood < 1 ||
      formData.likelihood > 5
    ) {
      validationErrors.likelihood = 'Likelihood must be an integer between 1 and 5.';
    }

    // Impact
    if (
      !Number.isInteger(formData.impact) ||
      formData.impact < 1 ||
      formData.impact > 5
    ) {
      validationErrors.impact = 'Impact must be an integer between 1 and 5.';
    }

    // Owner
    if (trimmedOwner.length > 100) {
      validationErrors.owner = 'Owner cannot exceed 100 characters.';
    }

    // Treatment strategy
    if (trimmedTreatment.length > 2000) {
      validationErrors.treatmentStrategy = 'Treatment strategy cannot exceed 2000 characters.';
    }

    return validationErrors;
  };

  const resetForm = (): void => {
    setFormData({ ...initialFormData });
    setErrors({});
  };

  const closeModal = (): void => {
    if (isCreating) return;

    setNewModalOpen(false);
    resetForm();
  };

  const handleCreate = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    if (isCreating) return;

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsCreating(true);

    try {
      await risksApi.create({
        title: formData.title.trim(),
        category: formData.category.trim(),
        description: formData.description.trim(),
        likelihood: formData.likelihood,
        impact: formData.impact,
        owner: formData.owner.trim() || undefined,
        treatmentStrategy: formData.treatmentStrategy.trim() || undefined
      });

      setNewModalOpen(false);
      resetForm();

      await fetchRisks();
    } catch (error: unknown) {
      setErrors({
        general: getErrorMessage(error)
      });
    } finally {
      setIsCreating(false);
    }
  };

  const getScoreBadge = (score: number): string => {
    if (score >= 15) {
      return 'bg-error-container text-on-error-container border-error/30';
    }

    if (score >= 8) {
      return 'bg-amber-100 text-amber-800 border-amber-300';
    }

    return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  };

  const inputClass = (fieldError?: string): string =>
    `h-10 px-3 rounded-lg bg-surface-container-low border ${
      fieldError ? 'border-error' : 'border-outline-variant/30'
    } text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary`;

  const textareaClass = (fieldError?: string): string =>
    `p-3 rounded-lg bg-surface-container-low border ${
      fieldError ? 'border-error' : 'border-outline-variant/30'
    } text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary`;

  const ErrorMessage: React.FC<{ message?: string }> = ({ message }) => {
    if (!message) return null;

    return (
      <p className="text-error text-[11px] mt-1" role="alert">
        {message}
      </p>
    );
  };

  return (
    <div className="space-y-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-space-md">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
            Risk Register
          </h1>
          <p className="font-body-sm text-[13px] text-on-surface-variant mt-0.5">
            Track and manage organizational security risks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setNewModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-bold text-[13px] shadow-sm hover:bg-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">
            add_moderator
          </span>
          <span>Register New Risk</span>
        </button>
      </div>

      {/* Risks Table */}
      <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-surface-container-low/60 border-b border-outline-variant/30 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">Risk Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-center">Likelihood (1-5)</th>
                <th className="py-3 px-4 text-center">Impact (1-5)</th>
                <th className="py-3 px-4 text-center">Risk Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Treatment Strategy</th>
                <th className="py-3 px-4">Owner</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-outline-variant/20">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-on-surface-variant">
                    <div className="inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                    Loading risks...
                  </td>
                </tr>
              ) : risks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-on-surface-variant">
                    No registered risks found.
                  </td>
                </tr>
              ) : (
                risks.map((risk) => (
                  <tr
                    key={risk.id}
                    className="hover:bg-surface-container-low/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-on-surface">
                      <div>{risk.title}</div>
                      <span className="text-[11px] text-on-surface-variant font-normal line-clamp-1">
                        {risk.description}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-medium text-on-surface-variant">
                      {risk.category}
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-on-surface">
                      {risk.likelihood}
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-on-surface">
                      {risk.impact}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-bold border ${getScoreBadge(risk.riskScore)}`}>
                        {risk.riskScore} / 25
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-[11px] font-bold text-secondary uppercase bg-secondary-fixed/40 px-2 py-0.5 rounded-full">
                        {risk.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-on-surface-variant max-w-xs line-clamp-2">
                      {risk.treatmentStrategy || 'No strategy defined'}
                    </td>

                    <td className="py-3 px-4 text-on-surface-variant text-[12px]">
                      {risk.owner || 'Unassigned'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register New Risk Modal */}
      <Modal
        isOpen={newModalOpen}
        onClose={closeModal}
        title="Register Security Risk"
      >
        <form onSubmit={handleCreate} noValidate className="space-y-space-md text-[13px]">
          {errors.general && (
            <div
              className="p-3 rounded-lg bg-error-container text-on-error-container text-[12px]"
              role="alert"
            >
              {errors.general}
            </div>
          )}

          {/* Title */}
          <div className="flex flex-col space-y-1">
            <label htmlFor="risk-title" className="text-[12px] font-semibold text-on-surface">
              Risk Title
            </label>
            <input
              id="risk-title"
              type="text"
              required
              maxLength={150}
              value={formData.title}
              onChange={(event) => updateField('title', event.target.value)}
              placeholder="Brief title for the risk"
              className={inputClass(errors.title)}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'risk-title-error' : undefined}
            />
            <ErrorMessage message={errors.title} />
          </div>

          {/* Category */}
          <div className="flex flex-col space-y-1">
            <label htmlFor="risk-category" className="text-[12px] font-semibold text-on-surface">
              Category
            </label>
            <input
              id="risk-category"
              type="text"
              required
              minLength={3}
              maxLength={50}
              value={formData.category}
              onChange={(event) => updateField('category', event.target.value)}
              placeholder="e.g. Access Control, Cryptography, Supply Chain"
              className={inputClass(errors.category)}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'risk-category-error' : undefined}
            />
            <ErrorMessage message={errors.category} />
          </div>

          {/* Likelihood and Impact */}
          <div className="grid grid-cols-2 gap-space-sm">
            <div className="flex flex-col space-y-1">
              <label htmlFor="risk-likelihood" className="text-[12px] font-semibold text-on-surface">
                Likelihood (1-5)
              </label>
              <input
                id="risk-likelihood"
                type="number"
                min={1}
                max={5}
                step={1}
                required
                value={formData.likelihood}
                onChange={(event) =>
                  updateField(
                    'likelihood',
                    event.target.value === '' ? 0 : Number(event.target.value)
                  )
                }
                className={inputClass(errors.likelihood)}
                aria-invalid={Boolean(errors.likelihood)}
              />
              <ErrorMessage message={errors.likelihood} />
            </div>

            <div className="flex flex-col space-y-1">
              <label htmlFor="risk-impact" className="text-[12px] font-semibold text-on-surface">
                Impact (1-5)
              </label>
              <input
                id="risk-impact"
                type="number"
                min={1}
                max={5}
                step={1}
                required
                value={formData.impact}
                onChange={(event) =>
                  updateField(
                    'impact',
                    event.target.value === '' ? 0 : Number(event.target.value)
                  )
                }
                className={inputClass(errors.impact)}
                aria-invalid={Boolean(errors.impact)}
              />
              <ErrorMessage message={errors.impact} />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col space-y-1">
            <label htmlFor="risk-description" className="text-[12px] font-semibold text-on-surface">
              Description
            </label>
            <textarea
              id="risk-description"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={formData.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Describe the risk and its potential impact..."
              className={textareaClass(errors.description)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'risk-description-error' : undefined}
            />
            <ErrorMessage message={errors.description} />
            <span className="text-[10px] text-on-surface-variant text-right">
              {formData.description.length}/2000
            </span>
          </div>

          {/* Treatment Strategy */}
          <div className="flex flex-col space-y-1">
            <label htmlFor="risk-treatment" className="text-[12px] font-semibold text-on-surface">
              Treatment Strategy
            </label>
            <textarea
              id="risk-treatment"
              rows={2}
              maxLength={2000}
              value={formData.treatmentStrategy}
              onChange={(event) =>
                updateField('treatmentStrategy', event.target.value)
              }
              placeholder="Describe controls and mitigations..."
              className={textareaClass(errors.treatmentStrategy)}
              aria-invalid={Boolean(errors.treatmentStrategy)}
            />
            <ErrorMessage message={errors.treatmentStrategy} />
          </div>

          {/* Owner */}
          <div className="flex flex-col space-y-1">
            <label htmlFor="risk-owner" className="text-[12px] font-semibold text-on-surface">
              Owner (Optional)
            </label>
            <input
              id="risk-owner"
              type="text"
              maxLength={100}
              value={formData.owner}
              onChange={(event) => updateField('owner', event.target.value)}
              placeholder="Person responsible for this risk"
              className={inputClass(errors.owner)}
              aria-invalid={Boolean(errors.owner)}
            />
            <ErrorMessage message={errors.owner} />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-space-sm pt-space-sm border-t border-outline-variant/30">
            <button
              type="button"
              onClick={closeModal}
              disabled={isCreating}
              className="px-4 py-2 rounded-lg border border-outline-variant/40 text-on-surface hover:bg-surface-container disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-bold hover:bg-primary-container disabled:opacity-50"
            >
              {isCreating ? 'Registering...' : 'Add to Risk Register'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
