import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

export const EASE_SETTLE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface PageTransitionProps {
  transitionKey: string;
  children: React.ReactNode;
  className?: string;
}

export function PageTransition({ transitionKey, children, className }: PageTransitionProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={transitionKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: EASE_SETTLE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

interface AuthCardFrameProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCardFrame({ children, className = '' }: AuthCardFrameProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: EASE_SETTLE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerGroup({ children, className = '' }: StaggerGroupProps) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.035,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '' }: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.18, ease: EASE_SETTLE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AlertBannerProps {
  visible: boolean;
  children: React.ReactNode;
  className?: string;
}

export function AlertBanner({ visible, children, className = '' }: AlertBannerProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: EASE_SETTLE }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
