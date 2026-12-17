
import { useCallback, useEffect, useState } from 'react';
import { startRegistration } from '@simplewebauthn/browser';
import { authApi } from '../services/api.js';
import type { WebAuthnCredential } from '../types/index.js';

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred. Please try again.';
}

export default function PasskeyManagement() {
  const [credentials, setCredentials] = useState<WebAuthnCredential[]>([]);
  const [credentialName, setCredentialName] = useState('');
  const [password, setPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [selectedCredential, setSelectedCredential] =
    useState<WebAuthnCredential | null>(null);

  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadCredentials = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await authApi.getWebAuthnCredentials();
      setCredentials(result.credentials);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCredentials();
  }, [loadCredentials]);

  const handleRegister = async () => {
    if (!password.trim()) {
      setError('Enter your current password to register a passkey.');
      return;
    }

    setIsRegistering(true);
    setError(null);
    setSuccess(null);

    try {
      const optionsJSON =
        await authApi.getWebAuthnRegistrationOptions(password);

      const response = await startRegistration({ optionsJSON });

      await authApi.verifyWebAuthnRegistration({
        response,
        ...(credentialName.trim()
          ? { credentialName: credentialName.trim() }
          : {})
      });

      setPassword('');
      setCredentialName('');
      setSuccess('Your passkey has been registered successfully.');

      await loadCredentials();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsRegistering(false);
    }
  };

  const openDeleteModal = (credential: WebAuthnCredential) => {
    setSelectedCredential(credential);
    setDeletePassword('');
    setShowDeletePassword(false);
    setError(null);
    setSuccess(null);
  };

  const closeDeleteModal = () => {
    if (deletingId !== null) return;

    setSelectedCredential(null);
    setDeletePassword('');
    setShowDeletePassword(false);
  };

  const handleDelete = async () => {
    if (!selectedCredential) return;

    if (!deletePassword.trim()) {
      setError('Enter your current password to remove this passkey.');
      return;
    }

    setDeletingId(selectedCredential.id);
    setError(null);

    try {
      await authApi.deleteWebAuthnCredential(
        selectedCredential.id,
        deletePassword
      );

      setCredentials((current) =>
        current.filter((item) => item.id !== selectedCredential.id)
      );

      setSuccess(`"${selectedCredential.name}" was removed successfully.`);
      setSelectedCredential(null);
      setDeletePassword('');
      setShowDeletePassword(false);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-2xl text-indigo-600">
                key
              </span>

              <h2 className="text-lg font-semibold text-slate-900">
                Passkeys & Security Keys
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Manage passkeys and security keys used to sign in securely without
              your password.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCredentials()}
            disabled={isLoading || isRegistering || deletingId !== null}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">
              refresh
            </span>
            Refresh
          </button>
        </div>

        {error && !selectedCredential && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        <div className="mb-5 space-y-4 rounded-xl bg-slate-50 p-4">
          <div>
            <label
              htmlFor="passkey-name"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Passkey name
              <span className="ml-1 font-normal text-slate-400">
                (optional)
              </span>
            </label>

            <input
              id="passkey-name"
              type="text"
              value={credentialName}
              onChange={(event) => setCredentialName(event.target.value)}
              maxLength={100}
              placeholder="e.g. My Windows Laptop"
              disabled={isRegistering || deletingId !== null}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="passkey-password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Current Password
            </label>

            <input
              id="passkey-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter your account password"
              disabled={isRegistering || deletingId !== null}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-50"
            />

            <p className="mt-2 text-xs text-slate-500">
              Your current password is required to register a passkey.
              Removing a passkey will ask for your password separately.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRegister()}
            disabled={
              isRegistering ||
              isLoading ||
              deletingId !== null ||
              !password.trim()
            }
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">
              {isRegistering ? 'progress_activity' : 'add'}
            </span>

            {isRegistering ? 'Registering...' : 'Add passkey'}
          </button>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">
            Registered passkeys
          </h3>

          {isLoading ? (
            <div className="py-6 text-center text-sm text-slate-500">
              Loading passkeys...
            </div>
          ) : credentials.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
              <span className="material-symbols-outlined text-3xl text-slate-400">
                key_off
              </span>

              <p className="mt-2 text-sm font-medium text-slate-700">
                No passkeys registered
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Add a passkey to enable passwordless sign-in.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {credentials.map((credential) => (
                <div
                  key={credential.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <span className="material-symbols-outlined">
                        key
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {credential.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Added{' '}
                        {new Date(credential.createdAt).toLocaleDateString()}
                        {credential.lastUsedAt
                          ? ` · Last used ${new Date(
                              credential.lastUsedAt
                            ).toLocaleDateString()}`
                          : ' · Not used yet'}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {credential.deviceType ?? 'Device type unavailable'}
                        {credential.backedUp ? ' · Synced' : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDeleteModal(credential)}
                    disabled={deletingId !== null || isRegistering}
                    className="inline-flex items-center justify-center gap-1 self-start rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
                  >
                    <span className="material-symbols-outlined text-lg">
                      delete
                    </span>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {selectedCredential && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDeleteModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-passkey-title"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <span className="material-symbols-outlined text-xl">
                    key_off
                  </span>
                </div>

                <div>
                  <h3
                    id="delete-passkey-title"
                    className="font-semibold text-slate-900"
                  >
                    Remove passkey
                  </h3>
                  <p className="text-xs text-slate-500">
                    Security verification required
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingId !== null}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <p className="text-sm text-slate-600">
                  You are about to remove this registered security credential:
                </p>

                <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="material-symbols-outlined text-2xl text-indigo-600">
                    key
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {selectedCredential.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Registered passkey
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="delete-passkey-password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Confirm your current password
                </label>

                <div className="relative">
                  <input
                    id="delete-passkey-password"
                    type={showDeletePassword ? 'text' : 'password'}
                    value={deletePassword}
                    onChange={(event) => {
                      setDeletePassword(event.target.value);
                      setError(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && deletePassword.trim()) {
                        void handleDelete();
                      }

                      if (event.key === 'Escape') {
                        closeDeleteModal();
                      }
                    }}
                    autoComplete="current-password"
                    autoFocus
                    placeholder="Enter your account password"
                    disabled={deletingId !== null}
                    className="w-full rounded-lg border border-slate-200 px-3 py-3 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-50"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowDeletePassword((current) => !current)
                    }
                    disabled={deletingId !== null}
                    aria-label={
                      showDeletePassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {showDeletePassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-600">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                <span className="material-symbols-outlined shrink-0 text-xl text-red-600">
                  warning
                </span>

                <div>
                  <p className="text-sm font-semibold text-red-800">
                    Permanent removal
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-red-700">
                    This action will permanently remove this passkey from your
                    SecureOrg account. You will no longer be able to use this
                    credential to sign in.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deletingId !== null}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={!deletePassword.trim() || deletingId !== null}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId !== null ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-lg">
                        progress_activity
                      </span>
                      Removing...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-lg">
                        delete
                      </span>
                      Remove Passkey
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
