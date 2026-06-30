import { useNavigate } from 'react-router-dom';
import styles from './PageBackButton.module.css';

const PageBackButton = ({ fallback = '/', label = '返回上一级' }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button type="button" className={styles.backButton} onClick={handleBack}>
      ← {label}
    </button>
  );
};

export default PageBackButton;
