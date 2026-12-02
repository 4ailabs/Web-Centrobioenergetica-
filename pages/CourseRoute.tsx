import React, { Suspense, lazy } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CD2026_COURSE_ID } from '../data/cognicionDiversa2026';

const CourseDetail = lazy(() => import('./CourseDetail'));
const CognicionDiversa2026 = lazy(() => import('../components/seminario/CognicionDiversa2026'));

// /course/:courseId — Cognición Diversa 2026 tiene su propia vista (la de las
// jornadas de Framer); el resto de los cursos usa la página de curso común.
const CourseRoute: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user, isAuthenticated } = useAuth();
  if (courseId === String(CD2026_COURSE_ID)) {
    const hasAccess = Boolean(isAuthenticated && (
      user?.isAdmin || user?.enrolledCourses?.includes(courseId) || user?.subscriptionStatus === 'active'
    ));
    return (
      <Suspense fallback={null}>
        <CognicionDiversa2026 hasAccess={hasAccess} isAdmin={Boolean(user?.isAdmin)} />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={null}>
      <CourseDetail />
    </Suspense>
  );
};

export default CourseRoute;
