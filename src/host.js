import React from 'react';
import { useSelector } from "@flownet/react-app-state";

export default ({ app }) => {
  const formVersion = useSelector(state => state.default.formVersion);

  const ActiveForm = formVersion ? app.activeForm : React.Fragment;
  const backgroundImage = app.getBackgroundImage() || undefined;
  const backgroundColor = app.getBackgroundColor() || undefined;
  
  return (
    <div style={{ height: '100%', backgroundImage: `url(${backgroundImage})`, backgroundColor }}>
      <ActiveForm />
    </div>
  );
}