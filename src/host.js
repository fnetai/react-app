import React from 'react';
import Box from '@mui/material/Box';
import { useSelector } from "@flownet/react-app-state";

export default ({ app }) => {
  const formVersion = useSelector(state => state.default.formVersion);

  const ActiveForm = formVersion ? app.activeForm : React.Fragment;
  const backgroundImage = app.getBackgroundImage() || undefined;
  const backgroundColor = app.getBackgroundColor() || undefined;

  // React.useEffect(() => {
  //   console.log(`Form version changed to ${formVersion}`);
  // }, [formVersion]);

  return (
    <Box sx={{ height: '100%', backgroundImage, backgroundColor }}>
      <ActiveForm />
    </Box>
  );
}