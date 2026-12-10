import { useState } from 'react';
import { Sidebar } from './Sidebar.jsx';

export const AppLayout = ({
  header,
  children,
  footerText = 'FlowLock — Dependencies decide what moves next.',
  onInspectDependencies
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-flow-primary text-flow-main">
      <Sidebar
        onInspectDependencies={onInspectDependencies}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        {header}
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="text-center px-5 py-5 text-xs text-flow-dim border-t border-flow-border mt-auto">
          {footerText}
        </footer>
      </div>
    </div>
  );
};
