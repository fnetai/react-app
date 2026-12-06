import React from 'react';

/**
 * What the App draws: the form that is on the screen, in an element that fills the one
 * the App was given.
 */

// A form that cannot be drawn must not leave an empty page: say what happened.
class Shown extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div role="alert" style={{ padding: '1.5rem', fontFamily: 'system-ui, sans-serif', lineHeight: 1.5 }}>
        <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>This screen could not be shown.</p>
        <p style={{ margin: '0.5rem 0 0', fontSize: '1rem', opacity: 0.7, overflowWrap: 'anywhere' }}>{String(error?.message || error)}</p>
      </div>
    );
  }
}

export default ({ app }) => {
  const screen = React.useSyncExternalStore(app.subscribe, app.getScreen, app.getScreen);

  const ActiveForm = app.activeForm || React.Fragment;
  const backgroundImage = app.getBackgroundImage();
  const backgroundColor = app.getBackgroundColor();
  const hasBackground = !!backgroundImage || !!backgroundColor;

  const style = {
    height: '100%',
    ...(backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}),
    ...(backgroundColor ? { backgroundColor } : {}),
    // A background of the app is seen through the frame of a form (@fnet/react-layout-asya).
    ...(hasBackground ? { '--asya-bg': 'transparent' } : {})
  };

  return (
    <div style={style}>
      {/* Each form that is shown starts clean, also after one that failed. A change of the
          background is not a new form: what is typed stays. */}
      <Shown key={screen.form}>
        <ActiveForm />
      </Shown>
    </div>
  );
}
