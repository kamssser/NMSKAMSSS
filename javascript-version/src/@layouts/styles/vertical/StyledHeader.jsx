// Third-party Imports
import styled from '@emotion/styled'

// Config Imports
import themeConfig from '@configs/themeConfig'

// Util Imports
import { verticalLayoutClasses } from '@layouts/utils/layoutClasses'

const StyledHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: center;
  inline-size: 100%;
  flex-shrink: 0;
  min-block-size: var(--header-height);
  position: sticky;
  top: 0;
  z-index: var(--header-z-index);

  .${verticalLayoutClasses.navbar} {
    position: relative;
    padding-block: 10px;
    padding-inline: ${themeConfig.layoutPadding}px;
    inline-size: calc(100% - ${themeConfig.layoutPadding * 2}px);
    margin-inline: auto;
    max-inline-size: ${themeConfig.compactContentWidth}px;
    background: var(--glass-bg);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--glass-border);
    border-radius: 12px;
    margin-block-start: 10px;
    box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
  }

  ${({ overrideStyles }) => overrideStyles}
`

export default StyledHeader
