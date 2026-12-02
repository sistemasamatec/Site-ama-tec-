import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Não foi possível concluir a operação. Tente recarregar a página.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Permissões insuficientes para aceder a este recurso do ERP. Verifique a sua conta autenticada.';
      }
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F5F8FB]">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <h2 className="text-xl font-bold text-[#0B1F3A] mb-2">
              Ocorreu um erro técnico
            </h2>
            <p className="text-sm text-slate-600 mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg hover:bg-[#123E68] transition-colors"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
