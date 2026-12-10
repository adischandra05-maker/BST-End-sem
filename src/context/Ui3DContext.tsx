import React, { createContext, useContext } from 'react';

interface Ui3DContextValue {
  enable3DButtons: boolean;
}

const Ui3DContext = createContext<Ui3DContextValue>({ enable3DButtons: true });

export const Ui3DProvider: React.FC<{
  enable3DButtons: boolean;
  children: React.ReactNode;
}> = ({ enable3DButtons, children }) => {
  return (
    <Ui3DContext.Provider value={{ enable3DButtons }}>{children}</Ui3DContext.Provider>
  );
};

export function useUi3D() {
  return useContext(Ui3DContext);
}
