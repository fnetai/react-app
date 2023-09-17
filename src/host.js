import * as React from 'react';
import Box from '@mui/material/Box';
import { useSelector } from "@flownet/react-app-state";

export default ({ app }) => {
  const formVersion = useSelector(state => state.default.formVersion);
  const backgroundImageVersion = useSelector(state => state.default.backgroundImageVersion);
  const backgroundColorVersion = useSelector(state => state.default.backgroundColorVersion);

  const ActiveForm = formVersion ? app.activeForm : React.Fragment;

  const backgroundImage = backgroundImageVersion ? app.getBackgroundImage() : undefined;
  const backgroundColor = backgroundColorVersion ? app.getBackgroundColor() : undefined;

  return (
    <Box sx={{ height: '100%', backgroundImage, backgroundColor }}>
      <ActiveForm />
    </Box>
  );
}